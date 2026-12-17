// File: src/app/actions/users.ts
"use server";

import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { authTokens, clients, hosts, users } from "@/db/schema";
import { assertRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { createInvite } from "@/lib/invites";
import { destroyAllSessionsForUser } from "@/lib/session";
import type { ActionState } from "@/lib/utils";
import { emailSchema, fieldErrors, formToObject } from "@/lib/validation";

const inviteTeamSchema = z.object({
  email: emailSchema,
  role: z.enum(["STAFF", "SUPER_ADMIN"], { message: "Choose a role." }),
});

/** Invite a staff member or another super admin. */
export async function inviteTeamMemberAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await assertRole(["SUPER_ADMIN"]);
  const parsed = inviteTeamSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const res = await createInvite({
    email: parsed.data.email,
    role: parsed.data.role,
    invitedById: me.id,
    inviterName: me.name,
  });
  if (res.error) return { fieldErrors: { email: [res.error] } };

  await logActivity({ actorId: me.id, action: "invite.sent", entityType: "invite", details: { email: parsed.data.email, role: parsed.data.role } });
  refresh();
  return { success: `Invite sent to ${parsed.data.email}.` };
}

/** Activate or suspend any user (not yourself). */
export async function setUserStatusAction(userId: string, status: "ACTIVE" | "SUSPENDED") {
  const me = await assertRole(["SUPER_ADMIN"]);
  if (userId === me.id) throw new Error("You can't change your own status.");

  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user) throw new Error("User not found.");

  await db.update(users).set({ status }).where(eq(users.id, userId));
  if (status === "SUSPENDED") await destroyAllSessionsForUser(userId);

  await logActivity({ actorId: me.id, action: status === "ACTIVE" ? "user.activated" : "user.suspended", entityType: "user", entityId: userId, details: { email: user.email } });
  refresh();
}

/** Change a team member between Staff and Super Admin. */
export async function setTeamRoleAction(userId: string, role: "STAFF" | "SUPER_ADMIN") {
  const me = await assertRole(["SUPER_ADMIN"]);
  if (userId === me.id) throw new Error("You can't change your own role.");
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user || (user.role !== "STAFF" && user.role !== "SUPER_ADMIN")) throw new Error("Only team members can change role.");

  await db.update(users).set({ role }).where(eq(users.id, userId));
  await logActivity({ actorId: me.id, action: "user.role_changed", entityType: "user", entityId: userId, details: { role } });
  refresh();
}

/** Cancel an open invite. */
export async function revokeInviteAction(inviteId: string) {
  const me = await assertRole(["SUPER_ADMIN"]);
  await db.update(authTokens).set({ usedAt: new Date() }).where(eq(authTokens.id, inviteId));
  await logActivity({ actorId: me.id, action: "invite.revoked", entityType: "invite", entityId: inviteId });
  refresh();
}

/** Send a fresh link for an open invite (the old link stops working). */
export async function resendInviteAction(inviteId: string) {
  const me = await assertRole(["SUPER_ADMIN"]);
  const invite = await db.query.authTokens.findFirst({ where: eq(authTokens.id, inviteId) });
  if (!invite || invite.type !== "INVITE" || !invite.role) throw new Error("Invite not found.");

  let context: string | undefined;
  if (invite.clientId) {
    const client = await db.query.clients.findFirst({ where: eq(clients.id, invite.clientId), columns: { companyName: true } });
    context = client?.companyName;
  }
  if (invite.hostId) {
    const host = await db.query.hosts.findFirst({ where: eq(hosts.id, invite.hostId), columns: { id: true } });
    if (!host) throw new Error("Host no longer exists.");
  }

  await createInvite({
    email: invite.email,
    role: invite.role,
    clientId: invite.clientId,
    hostId: invite.hostId,
    invitedById: me.id,
    inviterName: me.name,
    context,
  });
  await logActivity({ actorId: me.id, action: "invite.resent", entityType: "invite", details: { email: invite.email } });
  refresh();
}