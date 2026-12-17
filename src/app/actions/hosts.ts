// File: src/app/actions/hosts.ts
"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { hostClients, hosts, users } from "@/db/schema";
import { ADMIN_ROLES, assertRole, type CurrentUser } from "@/lib/auth";
import { manageableClientIds } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { createInvite } from "@/lib/invites";
import { destroyAllSessionsForUser } from "@/lib/session";
import type { ActionState } from "@/lib/utils";
import { fieldErrors, formToObject, hostSchema } from "@/lib/validation";

/** Replaces the host's brand links, but only for brands this user may manage. */
async function saveHostClients(me: CurrentUser, hostId: string, formData: FormData) {
  const selected = formData.getAll("clientIds").map(String);
  const allowed = await manageableClientIds(me); // null = all
  const toLink = allowed ? selected.filter((id) => allowed.includes(id)) : selected;

  await db.transaction(async (tx) => {
    if (allowed === null) {
      await tx.delete(hostClients).where(eq(hostClients.hostId, hostId));
    } else if (allowed.length) {
      await tx.delete(hostClients).where(and(eq(hostClients.hostId, hostId), inArray(hostClients.clientId, allowed)));
    }
    if (toLink.length) {
      await tx.insert(hostClients).values(toLink.map((clientId) => ({ hostId, clientId }))).onConflictDoNothing();
    }
  });
}

export async function createHostAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await assertRole(ADMIN_ROLES);
  const parsed = hostSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;

  const [host] = await db
    .insert(hosts)
    .values({
      displayName: d.displayName,
      email: d.email ?? null,
      phone: d.phone ?? null,
      tiktokHandle: d.tiktokHandle ?? null,
      youtubeHandle: d.youtubeHandle ?? null,
      notes: d.notes ?? null,
      status: d.status,
    })
    .returning({ id: hosts.id });

  await saveHostClients(me, host.id, formData);
  await logActivity({ actorId: me.id, action: "host.created", entityType: "host", entityId: host.id, details: { name: d.displayName } });
  redirect(`/admin/hosts/${host.id}`);
}

export async function updateHostAction(hostId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await assertRole(ADMIN_ROLES);
  const parsed = hostSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;

  const host = await db.query.hosts.findFirst({ where: eq(hosts.id, hostId) });
  if (!host) return { error: "Host not found." };

  await db
    .update(hosts)
    .set({
      displayName: d.displayName,
      email: d.email ?? null,
      phone: d.phone ?? null,
      tiktokHandle: d.tiktokHandle ?? null,
      youtubeHandle: d.youtubeHandle ?? null,
      notes: d.notes ?? null,
      status: d.status,
    })
    .where(eq(hosts.id, hostId));

  // An inactive host can no longer sign in
  if (host.userId) {
    await db
      .update(users)
      .set({ status: d.status === "ACTIVE" ? "ACTIVE" : "SUSPENDED" })
      .where(eq(users.id, host.userId));
    if (d.status === "INACTIVE") await destroyAllSessionsForUser(host.userId);
  }

  await saveHostClients(me, hostId, formData);
  await logActivity({ actorId: me.id, action: "host.updated", entityType: "host", entityId: hostId });
  refresh();
  return { success: "Host saved." };
}

export async function inviteHostLoginAction(hostId: string): Promise<ActionState> {
  const me = await assertRole(ADMIN_ROLES);
  const host = await db.query.hosts.findFirst({ where: eq(hosts.id, hostId) });
  if (!host) return { error: "Host not found." };
  if (host.userId) return { error: "This host already has a login." };
  if (!host.email) return { error: "Add an email address for this host first." };

  const res = await createInvite({
    email: host.email,
    role: "HOST",
    hostId: host.id,
    invitedById: me.id,
    inviterName: me.name,
  });
  if (res.error) return { error: res.error };

  await logActivity({ actorId: me.id, action: "invite.sent", entityType: "invite", entityId: hostId, details: { email: host.email, role: "HOST" } });
  refresh();
  return { success: `Invite sent to ${host.email}.` };
}