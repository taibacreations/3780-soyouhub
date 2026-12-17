// File: src/app/api/avatars/[userId]/route.ts
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userAvatars } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

/** Serves a user's profile photo to signed-in users. */
export async function GET(_request: Request, ctx: RouteContext<"/api/avatars/[userId]">) {
  const me = await getCurrentUser();
  if (!me) return new Response("Unauthorized", { status: 401 });

  const { userId } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return new Response("Not found", { status: 404 });

  const row = await db.query.userAvatars.findFirst({ where: eq(userAvatars.userId, userId) });
  if (!row) return new Response("Not found", { status: 404 });

  return new Response(Buffer.from(row.data, "base64"), {
    headers: {
      "Content-Type": row.mimeType,
      // The URL changes whenever the photo changes (?v=...), so it can be cached for long
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}