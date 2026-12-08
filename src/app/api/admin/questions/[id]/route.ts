import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { apiError, assertSameOrigin, HttpError } from "@/lib/api";
import { questionAnswerSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const admin = await requireRole("ADMIN");
    const { id } = await params;
    const input = questionAnswerSchema.parse(await request.json());
    const current = await db.question.findUnique({ where: { id } });
    if (!current) throw new HttpError(404, "Вопрос не найден");
    const answeredAt = new Date();
    const question = await db.$transaction(async (tx) => {
      const updated = await tx.question.update({
        where: { id },
        data: { answer: input.answer, answeredById: admin.id, answeredAt },
      });
      await tx.notification.upsert({
        where: { questionId: id },
        create: { userId: current.userId, questionId: id },
        update: { isRead: false, createdAt: answeredAt },
      });
      return updated;
    });
    await writeAudit(admin.id, "QUESTION_ANSWERED", "Question", id, { audience: current.audience });
    return NextResponse.json({ question });
  } catch (error) {
    return apiError(error);
  }
}
