import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, isVerifiedSpecialist } from "@/lib/auth";
import { apiError, HttpError } from "@/lib/api";
import { readStoredFile } from "@/lib/storage";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const download = await db.download.findUnique({ where: { id }, include: { media: true } });
    if (!download || !download.isPublished) throw new HttpError(404, "Файл не найден");
    if (download.audience === "SPECIALIST") {
      const user = await getCurrentUser();
      if (!user) throw new HttpError(401, "Требуется вход в аккаунт");
      if (!isVerifiedSpecialist(user)) throw new HttpError(403, "Материал доступен только подтверждённым специалистам");
    }
    const data = await readStoredFile(download.media.storageKey);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": download.media.mimeType,
        "Content-Length": String(data.length),
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(download.media.originalName)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
