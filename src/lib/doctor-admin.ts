import { NextRequest } from "next/server";
import { db } from "./db";
import { doctorSchema } from "./validation";
import { HttpError } from "./api";
import { storeFile, validateUpload } from "./storage";

export async function parseDoctorRequest(request: NextRequest) {
  if (!request.headers.get("content-type")?.includes("multipart/form-data")) {
    return { input: doctorSchema.parse(await request.json()), photo: null, removePhoto: false };
  }

  const form = await request.formData();
  return {
    input: doctorSchema.parse(JSON.parse(String(form.get("payload") || "{}"))),
    photo: form.get("photo"),
    removePhoto: form.get("removePhoto") === "true",
  };
}

export async function saveDoctorPhoto(photo: FormDataEntryValue | null, uploadedById: string) {
  if (!(photo instanceof File) || photo.size === 0) return undefined;
  if (!photo.type.startsWith("image/")) throw new HttpError(400, "Фото должно быть изображением");
  const data = await validateUpload(photo);
  const storageKey = await storeFile(data, photo.type);
  return db.media.create({
    data: {
      storageKey,
      originalName: photo.name.slice(0, 240),
      mimeType: photo.type,
      size: photo.size,
      uploadedById,
      isPublic: true,
    },
  });
}
