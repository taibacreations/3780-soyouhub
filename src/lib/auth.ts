// File: src/lib/auth.ts
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { clients, hosts, staffAssignments, userAvatars, users, type Role } from "@/db/schema";
import { avatarUrl } from "./avatar";
import { readSessionUserId } from "./session";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: "PENDING" | "ACTIVE" | "SUSPENDED";
  emailVerified: boolean;
  clientId: string | null;
  clientStatus: "PENDING" | "ACTIVE" | "SUSPENDED" | "REJECTED" | null;
  clientName: string | null;
  avatarUrl: string | null;
};

/** Current signed-in user (deduplicated per request), or null. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const userId = await readSessionUserId();
  if (!userId) return null;

  const row = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      status: users.status,
      emailVerifiedAt: users.emailVerifiedAt,
      clientId: users.clientId,
      clientStatus: clients.status,
      clientName: clients.companyName,
      avatarUpdatedAt: userAvatars.updatedAt,
    })
    .from(users)
    .leftJoin(clients, eq(users.clientId, clients.id))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);

  const u = row[0];
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    status: u.status,
    emailVerified: !!u.emailVerifiedAt,
    clientId: u.clientId,
    clientStatus: u.clientStatus ?? null,
    clientName: u.clientName ?? null,
    avatarUrl: avatarUrl(u.id, u.avatarUpdatedAt),
  };
});

export const ADMIN_ROLES: Role[] = ["SUPER_ADMIN", "STAFF"];

export function homePathFor(role: Role) {
  switch (role) {
    case "SUPER_ADMIN":
    case "STAFF":
      return "/admin";
    case "CLIENT":
      return "/dashboard";
    case "HOST":
      return "/host";
  }
}

/** True when the account may use the portal (not pending, suspended or awaiting verification). */
export function isFullyActive(user: CurrentUser) {
  if (user.status !== "ACTIVE" || !user.emailVerified) return false;
  if (user.role === "CLIENT" && user.clientStatus !== "ACTIVE") return false;
  return true;
}

/** Requires a signed-in, active user. Sends others to /login or /pending. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isFullyActive(user)) redirect("/pending");
  return user;
}

/** Requires one of the given roles. Other signed-in users go to their own home. */
export async function requireRole(roles: Role[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect(homePathFor(user.role));
  return user;
}

/** Throws for use inside Server Actions, where a redirect would hide the problem. */
export async function assertRole(roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || !isFullyActive(user) || !roles.includes(user.role)) {
    throw new Error("You do not have permission to do this.");
  }
  return user;
}

/** Super admins see every client; staff only their assigned clients. */
export async function canManageClient(user: CurrentUser, clientId: string) {
  if (user.role === "SUPER_ADMIN") return true;
  if (user.role !== "STAFF") return false;
  const row = await db.query.staffAssignments.findFirst({
    where: and(eq(staffAssignments.staffId, user.id), eq(staffAssignments.clientId, clientId)),
  });
  return !!row;
}

export async function assertCanManageClient(user: CurrentUser, clientId: string) {
  if (!(await canManageClient(user, clientId))) {
    throw new Error("You do not have access to this client.");
  }
}

/** The host profile linked to a HOST user, if any. */
export async function getHostProfileForUser(userId: string) {
  return db.query.hosts.findFirst({ where: eq(hosts.userId, userId) });
}