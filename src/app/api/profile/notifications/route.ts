import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { apiError, assertSameOrigin } from "@/lib/api";

const include = {
  question: { select: { body: true, answer: true, audience: true, answeredAt: true } },
} as const;

export async function GET() {
  try {
    const user = await requireUser();
    const notifications = await db.notification.findMany({
      where: { userId: user.id },
      include,
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ notifications }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    await db.notification.updateMany({ where: { userId: user.id, isRead: false }, data: { isRead: true } });
    const notifications = await db.notification.findMany({ where: { userId: user.id }, include, orderBy: { createdAt: "desc" }, take: 100 });
    return NextResponse.json({ notifications });
  } catch (error) {
    return apiError(error);
  }
}
