// File: src/app/api/auth/verify-email/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { authTokens, users } from "@/db/schema";
import { hashToken } from "@/lib/tokens";
import { logActivity } from "@/lib/activity";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const target = new URL("/pending", request.url);

  if (token.length < 10) {
    target.searchParams.set("verify", "invalid");
    return NextResponse.redirect(target);
  }

  const row = await db.query.authTokens.findFirst({
    where: and(
      eq(authTokens.tokenHash, hashToken(token)),
      eq(authTokens.type, "VERIFY_EMAIL"),
      isNull(authTokens.usedAt),
      gt(authTokens.expiresAt, new Date()),
    ),
  });

  if (!row?.userId) {
    target.searchParams.set("verify", "invalid");
    return NextResponse.redirect(target);
  }

  const now = new Date();
  await db.update(users).set({ emailVerifiedAt: now }).where(eq(users.id, row.userId));
  await db.update(authTokens).set({ usedAt: now }).where(eq(authTokens.id, row.id));
  await logActivity({ actorId: row.userId, action: "auth.email_verified", entityType: "auth", entityId: row.userId });

  target.searchParams.set("verify", "ok");
  return NextResponse.redirect(target);
}