// File: src/lib/invites.ts
import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { authTokens, users, type Role } from "@/db/schema";
import { emails } from "./email";
import { generateToken, hashToken } from "./tokens";
import { ROLE_LABELS } from "./utils";

const INVITE_DAYS = 7;

/**
 * Creates an invite and emails it. Any earlier open invite for the same email is closed.
 * Returns an error message when the email already has an account.
 */
export async function createInvite(input: {
  email: string;
  role: Role;
  invitedById: string;
  inviterName: string;
  clientId?: string | null;
  hostId?: string | null;
  context?: string;
}): Promise<{ error?: string }> {
  const email = input.email.trim().toLowerCase();

  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) return { error: "A user with this email already exists." };

  await db
    .update(authTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(authTokens.email, email), eq(authTokens.type, "INVITE"), isNull(authTokens.usedAt)));

  const token = generateToken();
  await db.insert(authTokens).values({
    type: "INVITE",
    tokenHash: hashToken(token),
    email,
    role: input.role,
    clientId: input.clientId ?? null,
    hostId: input.hostId ?? null,
    invitedById: input.invitedById,
    expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
  });

  await emails.invite(email, ROLE_LABELS[input.role], input.inviterName, token, input.context);
  return {};
}