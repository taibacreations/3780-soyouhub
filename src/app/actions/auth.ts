// File: src/app/actions/auth.ts
"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { authTokens, clients, hosts, users } from "@/db/schema";
import { createSession, destroyAllSessionsForUser, destroySession } from "@/lib/session";
import { getCurrentUser, homePathFor, isFullyActive } from "@/lib/auth";
import { emails } from "@/lib/email";
import { logActivity } from "@/lib/activity";
import { generateToken, hashToken } from "@/lib/tokens";
import type { ActionState } from "@/lib/utils";
import {
  acceptInviteSchema,
  fieldErrors,
  formToObject,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  emailSchema,
} from "@/lib/validation";

const BCRYPT_ROUNDS = 12;

async function issueToken(type: "VERIFY_EMAIL" | "RESET_PASSWORD", userId: string, email: string, hours: number) {
  // Close older open tokens of the same type
  await db
    .update(authTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(authTokens.userId, userId), eq(authTokens.type, type), isNull(authTokens.usedAt)));

  const token = generateToken();
  await db.insert(authTokens).values({
    type,
    tokenHash: hashToken(token),
    email,
    userId,
    expiresAt: new Date(Date.now() + hours * 60 * 60 * 1000),
  });
  return token;
}

// ---------------- Login ----------------
export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { email, password } = parsed.data;

  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  const ok = user?.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !ok) return { error: "Incorrect email or password." };

  if (user.status === "SUSPENDED") {
    return { error: "This account is suspended. Please contact the SoYou Hub team." };
  }
  if (user.clientId) {
    const client = await db.query.clients.findFirst({ where: eq(clients.id, user.clientId) });
    if (client?.status === "SUSPENDED") return { error: "This brand account is suspended. Please contact the SoYou Hub team." };
    if (client?.status === "REJECTED") return { error: "This brand registration was not approved." };
  }

  await createSession(user.id);
  await logActivity({ actorId: user.id, action: "auth.login", entityType: "auth", entityId: user.id });

  const me = await getCurrentUser();
  redirect(me && isFullyActive(me) ? homePathFor(user.role) : "/pending");
}

// ---------------- Logout ----------------
export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

// ---------------- Brand self-registration ----------------
export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;

  const existing = await db.query.users.findFirst({ where: eq(users.email, d.email) });
  if (existing) return { fieldErrors: { email: ["An account with this email already exists. Try signing in."] } };

  const passwordHash = await bcrypt.hash(d.password, BCRYPT_ROUNDS);

  const userId = await db.transaction(async (tx) => {
    const [client] = await tx
      .insert(clients)
      .values({
        companyName: d.companyName,
        contactName: d.name,
        email: d.email,
        phone: d.phone ?? null,
        website: d.website ?? null,
        country: d.country ?? null,
        status: "PENDING",
      })
      .returning({ id: clients.id });

    const [user] = await tx
      .insert(users)
      .values({
        email: d.email,
        name: d.name,
        phone: d.phone ?? null,
        passwordHash,
        role: "CLIENT",
        status: "PENDING",
        clientId: client.id,
      })
      .returning({ id: users.id });
    return user.id;
  });

  const token = await issueToken("VERIFY_EMAIL", userId, d.email, 24);
  await emails.verifyEmail(d.email, d.name, token);

  const admins = await db.query.users.findMany({
    where: and(eq(users.role, "SUPER_ADMIN"), eq(users.status, "ACTIVE")),
    columns: { email: true },
  });
  if (admins.length) await emails.newRegistration(admins.map((a) => a.email), d.companyName, d.name, d.email);

  await logActivity({ actorId: userId, action: "client.registered", entityType: "client", details: { company: d.companyName } });

  await createSession(userId);
  redirect("/pending");
}

// ---------------- Email verification ----------------
export async function resendVerificationAction(): Promise<ActionState> {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  if (me.emailVerified) return { success: "Your email is already verified." };
  const token = await issueToken("VERIFY_EMAIL", me.id, me.email, 24);
  await emails.verifyEmail(me.email, me.name, token);
  return { success: "We sent a new verification link to your email." };
}

// ---------------- Forgot / reset password ----------------
export async function forgotPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { fieldErrors: { email: ["Enter a valid email address."] } };

  const user = await db.query.users.findFirst({ where: eq(users.email, parsed.data) });
  if (user && user.status !== "SUSPENDED" && user.passwordHash) {
    const token = await issueToken("RESET_PASSWORD", user.id, user.email, 1);
    await emails.resetPassword(user.email, user.name, token);
  }
  // Same message either way, so emails can't be discovered
  return { success: "If an account exists for this email, we've sent a password reset link." };
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const row = await db.query.authTokens.findFirst({
    where: and(
      eq(authTokens.tokenHash, hashToken(parsed.data.token)),
      eq(authTokens.type, "RESET_PASSWORD"),
      isNull(authTokens.usedAt),
      gt(authTokens.expiresAt, new Date()),
    ),
  });
  if (!row?.userId) return { error: "This reset link is invalid or has expired. Please request a new one." };

  const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS);
  await db.transaction(async (tx) => {
    // Opening the reset link proves the email address, so mark it verified too
    const user = await tx.query.users.findFirst({ where: eq(users.id, row.userId!) });
    await tx
      .update(users)
      .set({ passwordHash, emailVerifiedAt: user?.emailVerifiedAt ?? new Date() })
      .where(eq(users.id, row.userId!));
    await tx.update(authTokens).set({ usedAt: new Date() }).where(eq(authTokens.id, row.id));
  });
  await destroyAllSessionsForUser(row.userId);
  await logActivity({ actorId: row.userId, action: "auth.password_reset", entityType: "auth", entityId: row.userId });

  redirect("/login?reset=1");
}

// ---------------- Accept invite ----------------
export async function acceptInviteAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = acceptInviteSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const invite = await db.query.authTokens.findFirst({
    where: and(
      eq(authTokens.tokenHash, hashToken(parsed.data.token)),
      eq(authTokens.type, "INVITE"),
      isNull(authTokens.usedAt),
      gt(authTokens.expiresAt, new Date()),
    ),
  });
  if (!invite || !invite.role) return { error: "This invite is invalid or has expired. Ask the team to send a new one." };

  const existing = await db.query.users.findFirst({ where: eq(users.email, invite.email) });
  if (existing) return { error: "An account with this email already exists. Please sign in instead." };

  const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS);
  const now = new Date();

  const userId = await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        email: invite.email,
        name: parsed.data.name,
        passwordHash,
        role: invite.role!,
        status: "ACTIVE",
        emailVerifiedAt: now,
        clientId: invite.role === "CLIENT" ? invite.clientId : null,
      })
      .returning({ id: users.id });

    if (invite.role === "HOST" && invite.hostId) {
      await tx.update(hosts).set({ userId: user.id }).where(eq(hosts.id, invite.hostId));
    }
    await tx.update(authTokens).set({ usedAt: now }).where(eq(authTokens.id, invite.id));
    return user.id;
  });

  await logActivity({ actorId: userId, action: "invite.accepted", entityType: "user", entityId: userId, details: { role: invite.role } });
  await createSession(userId);
  redirect(homePathFor(invite.role));
}