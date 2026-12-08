import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { apiError, assertSameOrigin } from "@/lib/api";
import { parseDoctorRequest, saveDoctorPhoto } from "@/lib/doctor-admin";
import { writeAudit } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const editor = await requireRole("EDITOR", "ADMIN");
    const { input, photo } = await parseDoctorRequest(request);
    const photoMedia = await saveDoctorPhoto(photo, editor.id);
    const doctor = await db.doctor.create({
      data: { ...input, organizationId: 1, photoMediaId: photoMedia?.id },
      include: { photoMedia: true },
    });
    await writeAudit(editor.id, "DOCTOR_CREATED", "Doctor", doctor.id);
    revalidatePath("/doctors");
    return NextResponse.json({ doctor }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
