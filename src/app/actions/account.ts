// File: src/app/actions/account.ts
"use server";

import bcrypt from "bcryptjs";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { sessions, userAvatars, users } from "@/db/schema";
import { AVATAR_MAX_BYTES } from "@/lib/avatar";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { SESSION_COOKIE } from "@/lib/session";
import { hashToken } from "@/lib/tokens";
import type { ActionState } from "@/lib/utils";
import { changePasswordSchema, fieldErrors, formToObject, profileSchema } from "@/lib/validation";

async function me() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Please sign in again.");
  return user;
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await me();
  const parsed = profileSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  await db.update(users).set({ name: parsed.data.name, phone: parsed.data.phone ?? null }).where(eq(users.id, user.id));
  refresh();
  return { success: "Profile saved." };
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await me();
  const parsed = changePasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const row = await db.query.users.findFirst({ where: eq(users.id, user.id) });
  const ok = row?.passwordHash ? await bcrypt.compare(parsed.data.currentPassword, row.passwordHash) : false;
  if (!ok) return { fieldErrors: { currentPassword: ["Current password is incorrect."] } };

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await db.update(users).set({ passwordHash }).where(eq(users.id, user.id));

  // Sign out other devices, keep this one
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(and(eq(sessions.userId, user.id), ne(sessions.id, hashToken(token))));
  }

  await logActivity({ actorId: user.id, action: "auth.password_changed", entityType: "auth", entityId: user.id });
  return { success: "Password updated. Other devices were signed out." };
}

// ---------------- Profile photo ----------------
export async function uploadAvatarAction(dataUrl: string): Promise<ActionState> {
  const user = await me();
  const match = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl ?? "");
  if (!match) return { error: "Please choose a JPG, PNG or WebP image." };

  const [, mimeType, data] = match;
  const bytes = Buffer.byteLength(data, "base64");
  if (bytes > AVATAR_MAX_BYTES) return { error: "That image is too large. Please choose a smaller one." };

  await db
    .insert(userAvatars)
    .values({ userId: user.id, mimeType, data, updatedAt: new Date() })
    .onConflictDoUpdate({ target: userAvatars.userId, set: { mimeType, data, updatedAt: new Date() } });

  await logActivity({ actorId: user.id, action: "user.avatar_updated", entityType: "user", entityId: user.id });
  refresh();
  return { success: "Profile photo updated." };
}

export async function removeAvatarAction(): Promise<ActionState> {
  const user = await me();
  await db.delete(userAvatars).where(eq(userAvatars.userId, user.id));
  refresh();
  return { success: "Profile photo removed." };
}