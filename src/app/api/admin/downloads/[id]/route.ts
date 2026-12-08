import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { apiError, assertSameOrigin, HttpError } from "@/lib/api";
import { deleteStoredFile, readStoredFile } from "@/lib/storage";
import { writeAudit } from "@/lib/audit";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole("EDITOR", "ADMIN");
    const { id } = await params;
    const download = await db.download.findUnique({ where: { id }, include: { media: true } });
    if (!download) throw new HttpError(404, "Материал не найден");
    const data = await readStoredFile(download.media.storageKey);
    return new Response(new Uint8Array(data), { headers: {
      "Content-Type": download.media.mimeType,
      "Content-Length": String(data.length),
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(download.media.originalName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const editor = await requireRole("EDITOR", "ADMIN");
    const { id } = await params;
    const download = await db.download.findUnique({ where: { id }, include: { media: true } });
    if (!download) throw new HttpError(404, "Материал не найден");
    await db.media.delete({ where: { id: download.mediaId } });
    await deleteStoredFile(download.media.storageKey);
    await writeAudit(editor.id, "DOWNLOAD_DELETED", "Download", id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
