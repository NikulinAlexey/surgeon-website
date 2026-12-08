import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { apiError } from "@/lib/api";

export async function GET(request: NextRequest) {
  try {
    await requireRole("ADMIN");
    const status = request.nextUrl.searchParams.get("status");
    const audience = request.nextUrl.searchParams.get("audience");
    const where: Prisma.QuestionWhereInput = {};
    if (status === "PENDING") where.answeredAt = null;
    if (status === "ANSWERED") where.answeredAt = { not: null };
    if (audience === "PATIENT" || audience === "SPECIALIST") where.audience = audience;
    const questions = await db.question.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, patronymic: true, role: true } },
        answeredBy: { select: { email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return NextResponse.json({ questions });
  } catch (error) {
    return apiError(error);
  }
}
