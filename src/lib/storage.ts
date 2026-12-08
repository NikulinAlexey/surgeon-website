import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env, hasS3Storage } from "./env";
import { HttpError } from "./api";

const ALLOWED_FILES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE = 8 * 1024 * 1024;
const EXTENSIONS_BY_MIME: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/bmp": ".bmp",
  "image/tiff": ".tif",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  "application/vnd.ms-powerpoint": ".ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
  "text/csv": ".csv",
  "text/plain": ".txt",
};
const DOWNLOAD_MIMES_BY_EXTENSION: Record<string, string> = {
  ...Object.fromEntries(Object.entries(EXTENSIONS_BY_MIME).map(([mimeType, extension]) => [extension, mimeType])),
  ".jpeg": "image/jpeg",
  ".tiff": "image/tiff",
};
const STORAGE_KEY_PATTERN = /^[a-f0-9-]+\.(?:pdf|jpe?g|png|webp|gif|bmp|tiff?|docx?|xlsx?|pptx?|csv|txt)$/;

function s3Client() {
  return new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    forcePathStyle: env.S3_FORCE_PATH_STYLE === "true",
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID!,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
    },
  });
}

function hasValidSignature(mimeType: string, data: Buffer) {
  if (mimeType === "application/pdf") return data.subarray(0, 4).toString() === "%PDF";
  if (mimeType === "image/jpeg") return data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
  if (mimeType === "image/png") return data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === "image/webp") return data.subarray(0, 4).toString() === "RIFF" && data.subarray(8, 12).toString() === "WEBP";
  if (mimeType === "image/gif") return ["GIF87a", "GIF89a"].includes(data.subarray(0, 6).toString());
  if (mimeType === "image/bmp") return data.subarray(0, 2).toString() === "BM";
  if (mimeType === "image/tiff") return data.subarray(0, 4).equals(Buffer.from([0x49, 0x49, 0x2a, 0x00])) || data.subarray(0, 4).equals(Buffer.from([0x4d, 0x4d, 0x00, 0x2a]));
  return false;
}

export async function validateUpload(file: File) {
  if (!ALLOWED_FILES.has(file.type)) throw new HttpError(400, "Допустимы PDF, JPEG, PNG и WebP");
  if (file.size <= 0 || file.size > MAX_FILE_SIZE) throw new HttpError(400, "Файл должен быть не больше 8 МБ");
  const data = Buffer.from(await file.arrayBuffer());
  if (!hasValidSignature(file.type, data)) throw new HttpError(400, "Содержимое файла не соответствует его типу");
  return data;
}

export async function validateDownload(file: File) {
  const extension = path.extname(file.name).toLowerCase();
  const mimeType = DOWNLOAD_MIMES_BY_EXTENSION[extension];
  if (!mimeType) throw new HttpError(400, "Допустимы PDF, изображения, Word, Excel, PowerPoint, CSV и TXT");
  if (file.size <= 0 || file.size > MAX_FILE_SIZE) throw new HttpError(400, "Файл должен быть не больше 8 МБ");
  const data = Buffer.from(await file.arrayBuffer());
  let valid = false;
  if (["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif", "image/bmp", "image/tiff"].includes(mimeType)) {
    valid = hasValidSignature(mimeType, data);
  } else if ([".docx", ".xlsx", ".pptx"].includes(extension)) {
    const directory = extension === ".docx" ? "word/" : extension === ".xlsx" ? "xl/" : "ppt/";
    valid = data.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) &&
      data.includes(Buffer.from("[Content_Types].xml")) && data.includes(Buffer.from(directory));
  } else if ([".doc", ".xls", ".ppt"].includes(extension)) {
    valid = data.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  } else {
    valid = !data.includes(0);
  }
  if (!valid) throw new HttpError(400, "Содержимое файла не соответствует его расширению");
  return { data, mimeType };
}

function assertStorageKey(storageKey: string) {
  if (!STORAGE_KEY_PATTERN.test(storageKey)) throw new HttpError(400, "Некорректный идентификатор файла");
}

export async function storeFile(data: Buffer, mimeType: string) {
  const extension = EXTENSIONS_BY_MIME[mimeType];
  if (!extension) throw new HttpError(400, "Неподдерживаемый тип файла");
  const storageKey = `${randomUUID()}${extension}`;

  if (hasS3Storage()) {
    await s3Client().send(new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: storageKey,
      Body: data,
      ContentType: mimeType,
      ServerSideEncryption: "AES256",
    }));
  } else {
    const directory = path.resolve(env.LOCAL_STORAGE_DIR);
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, storageKey), data, { mode: 0o600 });
  }
  return storageKey;
}

export async function readStoredFile(storageKey: string) {
  assertStorageKey(storageKey);
  if (hasS3Storage()) {
    const result = await s3Client().send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: storageKey }));
    if (!result.Body) throw new HttpError(404, "Файл не найден");
    return Buffer.from(await result.Body.transformToByteArray());
  }
  const directory = path.resolve(env.LOCAL_STORAGE_DIR);
  return readFile(path.join(directory, storageKey));
}

export async function deleteStoredFile(storageKey: string) {
  if (!STORAGE_KEY_PATTERN.test(storageKey)) return;
  if (hasS3Storage()) {
    await s3Client().send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: storageKey }));
    return;
  }
  try {
    await unlink(path.join(path.resolve(env.LOCAL_STORAGE_DIR), storageKey));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}
