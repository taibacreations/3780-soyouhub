// File: src/lib/access.ts
import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { clients, staffAssignments } from "@/db/schema";
import type { CurrentUser } from "./auth";

/** Client ids the user may manage. `null` means "all clients" (super admin). */
export async function manageableClientIds(user: CurrentUser): Promise<string[] | null> {
  if (user.role === "SUPER_ADMIN") return null;
  if (user.role !== "STAFF") return [];
  const rows = await db
    .select({ clientId: staffAssignments.clientId })
    .from(staffAssignments)
    .where(eq(staffAssignments.staffId, user.id));
  return rows.map((r) => r.clientId);
}

/** Client options (id + name) the user may pick in forms. */
export async function manageableClientOptions(user: CurrentUser) {
  const ids = await manageableClientIds(user);
  if (ids && ids.length === 0) return [];
  return db
    .select({ id: clients.id, companyName: clients.companyName, status: clients.status })
    .from(clients)
    .where(ids ? inArray(clients.id, ids) : undefined)
    .orderBy(asc(clients.companyName));
}