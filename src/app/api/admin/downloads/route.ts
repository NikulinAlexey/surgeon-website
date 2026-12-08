import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { apiError, assertSameOrigin, HttpError } from "@/lib/api";
import { downloadSchema } from "@/lib/validation";
import { deleteStoredFile, storeFile, validateDownload } from "@/lib/storage";
import { writeAudit } from "@/lib/audit";

export async function GET(request: NextRequest) {
  try {
    await requireRole("EDITOR", "ADMIN");
    const audience = request.nextUrl.searchParams.get("audience");
    const downloads = await db.download.findMany({
      where: audience === "PATIENT" || audience === "SPECIALIST" ? { audience } : undefined,
      include: { media: true },
      orderBy: [{ audience: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ downloads });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  let storageKey = "";
  let isPersisted = false;
  try {
    assertSameOrigin(request);
    const editor = await requireRole("EDITOR", "ADMIN");
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size <= 0) throw new HttpError(400, "Выберите файл");
    const input = downloadSchema.parse({
      title: form.get("title"),
      description: form.get("description") || "",
      audience: form.get("audience"),
      sortOrder: form.get("sortOrder") || 0,
    });
    const { data, mimeType } = await validateDownload(file);
    storageKey = await storeFile(data, mimeType);
    const download = await db.download.create({
      data: {
        ...input,
        slug: `${input.audience.toLowerCase()}-${randomUUID()}`,
        media: { create: {
          storageKey,
          originalName: file.name.slice(0, 240),
          mimeType,
          size: data.length,
          isPublic: input.audience === "PATIENT",
          uploadedById: editor.id,
        } },
      },
      include: { media: true },
    });
    isPersisted = true;
    await writeAudit(editor.id, "DOWNLOAD_CREATED", "Download", download.id, { audience: input.audience });
    return NextResponse.json({ download }, { status: 201 });
  } catch (error) {
    if (storageKey && !isPersisted) await deleteStoredFile(storageKey);
    return apiError(error);
  }
}
