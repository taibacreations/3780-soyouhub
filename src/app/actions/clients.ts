// File: src/app/actions/clients.ts
"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { clients, shops, staffAssignments, users } from "@/db/schema";
import { ADMIN_ROLES, assertCanManageClient, assertRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { emails } from "@/lib/email";
import { createInvite } from "@/lib/invites";
import { destroyAllSessionsForUser } from "@/lib/session";
import type { ActionState } from "@/lib/utils";
import { clientSchema, emailSchema, fieldErrors, formToObject, shopSchema } from "@/lib/validation";

// ---------------- Create client (admin / staff) ----------------
export async function createClientAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await assertRole(ADMIN_ROLES);
  const parsed = clientSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const sendInvite = formData.get("sendInvite") === "on";

  if (sendInvite) {
    const existing = await db.query.users.findFirst({ where: eq(users.email, d.email) });
    if (existing) return { fieldErrors: { email: ["A user with this email already exists."] } };
  }

  const [client] = await db
    .insert(clients)
    .values({
      companyName: d.companyName,
      contactName: d.contactName ?? null,
      email: d.email,
      phone: d.phone ?? null,
      website: d.website ?? null,
      country: d.country ?? null,
      notes: d.notes ?? null,
      // Created by the agency, so it's approved straight away
      status: "ACTIVE",
      approvedAt: new Date(),
      approvedById: me.id,
    })
    .returning({ id: clients.id });

  // Staff who create a client are assigned to it automatically
  if (me.role === "STAFF") {
    await db.insert(staffAssignments).values({ staffId: me.id, clientId: client.id });
  }

  if (sendInvite) {
    await createInvite({
      email: d.email,
      role: "CLIENT",
      clientId: client.id,
      invitedById: me.id,
      inviterName: me.name,
      context: d.companyName,
    });
  }

  await logActivity({ actorId: me.id, action: "client.created", entityType: "client", entityId: client.id, details: { company: d.companyName, invited: sendInvite } });
  redirect(`/admin/clients/${client.id}`);
}

// ---------------- Update client details ----------------
export async function updateClientAction(clientId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await assertRole(ADMIN_ROLES);
  await assertCanManageClient(me, clientId);

  const parsed = clientSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;

  await db
    .update(clients)
    .set({
      companyName: d.companyName,
      contactName: d.contactName ?? null,
      email: d.email,
      phone: d.phone ?? null,
      website: d.website ?? null,
      country: d.country ?? null,
      notes: d.notes ?? null,
    })
    .where(eq(clients.id, clientId));

  await logActivity({ actorId: me.id, action: "client.updated", entityType: "client", entityId: clientId });
  refresh();
  return { success: "Client details saved." };
}

// ---------------- Approve / reject / suspend / reactivate ----------------
type ClientStatusChange = "approve" | "reject" | "suspend" | "reactivate";

export async function changeClientStatusAction(clientId: string, change: ClientStatusChange) {
  const me = await assertRole(ADMIN_ROLES);
  await assertCanManageClient(me, clientId);

  const client = await db.query.clients.findFirst({ where: eq(clients.id, clientId) });
  if (!client) throw new Error("Client not found.");

  const clientUsers = await db.query.users.findMany({ where: eq(users.clientId, clientId) });

  if (change === "approve" || change === "reactivate") {
    await db
      .update(clients)
      .set({ status: "ACTIVE", ...(change === "approve" ? { approvedAt: new Date(), approvedById: me.id } : {}) })
      .where(eq(clients.id, clientId));
    // Activate the brand's users that were waiting for approval
    await db
      .update(users)
      .set({ status: "ACTIVE" })
      .where(and(eq(users.clientId, clientId), eq(users.status, "PENDING")));
    if (change === "approve") {
      for (const u of clientUsers) await emails.clientApproved(u.email, u.name, client.companyName);
    }
  } else if (change === "reject") {
    await db.update(clients).set({ status: "REJECTED" }).where(eq(clients.id, clientId));
    for (const u of clientUsers) {
      await destroyAllSessionsForUser(u.id);
      await emails.clientRejected(u.email, u.name, client.companyName);
    }
  } else if (change === "suspend") {
    await db.update(clients).set({ status: "SUSPENDED" }).where(eq(clients.id, clientId));
    for (const u of clientUsers) await destroyAllSessionsForUser(u.id);
  }

  await logActivity({ actorId: me.id, action: `client.${change}`, entityType: "client", entityId: clientId, details: { company: client.companyName } });
  refresh();
}

// ---------------- Invite another user for a client ----------------
export async function inviteClientUserAction(clientId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await assertRole(ADMIN_ROLES);
  await assertCanManageClient(me, clientId);

  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return { fieldErrors: { email: ["Enter a valid email address."] } };

  const client = await db.query.clients.findFirst({ where: eq(clients.id, clientId) });
  if (!client) return { error: "Client not found." };
  if (client.status !== "ACTIVE") return { error: "Approve or reactivate this client before inviting users." };

  const res = await createInvite({
    email: email.data,
    role: "CLIENT",
    clientId,
    invitedById: me.id,
    inviterName: me.name,
    context: client.companyName,
  });
  if (res.error) return { fieldErrors: { email: [res.error] } };

  await logActivity({ actorId: me.id, action: "invite.sent", entityType: "invite", entityId: clientId, details: { email: email.data, role: "CLIENT" } });
  refresh();
  return { success: `Invite sent to ${email.data}.` };
}

// ---------------- Staff assignment (super admin only) ----------------
export async function assignStaffAction(clientId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await assertRole(["SUPER_ADMIN"]);
  const selected = formData.getAll("staffIds").map(String);

  const validStaff = selected.length
    ? await db.query.users.findMany({
        where: and(inArray(users.id, selected), eq(users.role, "STAFF")),
        columns: { id: true },
      })
    : [];

  await db.transaction(async (tx) => {
    await tx.delete(staffAssignments).where(eq(staffAssignments.clientId, clientId));
    if (validStaff.length) {
      await tx.insert(staffAssignments).values(validStaff.map((s) => ({ staffId: s.id, clientId })));
    }
  });

  await logActivity({ actorId: me.id, action: "client.staff_assigned", entityType: "client", entityId: clientId, details: { staffIds: validStaff.map((s) => s.id) } });
  refresh();
  return { success: "Staff assignment saved." };
}

// ---------------- Shops (admin side) ----------------
export async function addShopAction(clientId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await assertRole(ADMIN_ROLES);
  await assertCanManageClient(me, clientId);
  return addShop(me.id, clientId, formData);
}

export async function deleteShopAction(shopId: string) {
  const me = await assertRole(ADMIN_ROLES);
  const shop = await db.query.shops.findFirst({ where: eq(shops.id, shopId) });
  if (!shop) return;
  await assertCanManageClient(me, shop.clientId);
  await db.delete(shops).where(eq(shops.id, shopId));
  await logActivity({ actorId: me.id, action: "shop.deleted", entityType: "shop", entityId: shopId, details: { name: shop.name } });
  refresh();
}

// ---------------- Shops (brand client side) ----------------
export async function addOwnShopAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await assertRole(["CLIENT"]);
  if (!me.clientId) return { error: "Your account is not linked to a brand." };
  return addShop(me.id, me.clientId, formData);
}

export async function deleteOwnShopAction(shopId: string) {
  const me = await assertRole(["CLIENT"]);
  const shop = await db.query.shops.findFirst({ where: eq(shops.id, shopId) });
  if (!shop || shop.clientId !== me.clientId) throw new Error("Shop not found.");
  if (shop.status === "CONNECTED") throw new Error("Disconnect this shop before removing it.");
  await db.delete(shops).where(eq(shops.id, shopId));
  await logActivity({ actorId: me.id, action: "shop.deleted", entityType: "shop", entityId: shopId, details: { name: shop.name } });
  refresh();
}

async function addShop(actorId: string, clientId: string, formData: FormData): Promise<ActionState> {
  const parsed = shopSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;

  const [shop] = await db
    .insert(shops)
    .values({ clientId, platform: d.platform, name: d.name, url: d.url ?? null, region: d.region ?? null })
    .returning({ id: shops.id });

  await logActivity({ actorId, action: "shop.created", entityType: "shop", entityId: shop.id, details: { name: d.name, platform: d.platform, clientId } });
  refresh();
  return { success: `${d.name} added.` };
}