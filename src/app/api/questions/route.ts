import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isVerifiedSpecialist, requireUser } from "@/lib/auth";
import { apiError, assertSameOrigin, HttpError } from "@/lib/api";
import { questionSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = questionSchema.parse(await request.json());
    if (input.audience === "SPECIALIST" && !isVerifiedSpecialist(user)) {
      throw new HttpError(403, "Вопросы в этом разделе доступны только подтверждённым специалистам");
    }
    await rateLimit("question", user.id, 5, 60 * 60 * 1000);
    const question = await db.question.create({ data: { ...input, userId: user.id } });
    return NextResponse.json({ question: { id: question.id, createdAt: question.createdAt } }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
