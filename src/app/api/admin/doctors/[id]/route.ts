import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { apiError, assertSameOrigin, HttpError } from "@/lib/api";
import { parseDoctorRequest, saveDoctorPhoto } from "@/lib/doctor-admin";
import { writeAudit } from "@/lib/audit";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const editor = await requireRole("EDITOR", "ADMIN");
    const { id } = await params;
    const { input, photo, removePhoto } = await parseDoctorRequest(request);
    const previous = await db.doctor.findUnique({ where: { id }, select: { photoMediaId: true } });
    if (!previous) throw new HttpError(404, "Врач не найден");
    const photoMedia = await saveDoctorPhoto(photo, editor.id);
    const doctor = await db.doctor.update({
      where: { id },
      data: { ...input, photoMediaId: photoMedia?.id ?? (removePhoto ? null : previous.photoMediaId) },
      include: { photoMedia: true },
    });
    await writeAudit(editor.id, "DOCTOR_UPDATED", "Doctor", id);
    revalidatePath("/doctors");
    return NextResponse.json({ doctor });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const editor = await requireRole("EDITOR", "ADMIN");
    const { id } = await params;
    await db.doctor.delete({ where: { id } });
    await writeAudit(editor.id, "DOCTOR_DELETED", "Doctor", id);
    revalidatePath("/doctors");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
