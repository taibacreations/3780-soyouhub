// File: src/lib/activity.ts
import "server-only";
import { db } from "@/db";
import { activityLogs } from "@/db/schema";

export async function logActivity(input: {
  actorId: string | null;
  action: string;
  entityType: "client" | "user" | "shop" | "host" | "invite" | "auth";
  entityId?: string | null;
  details?: Record<string, unknown>;
}) {
  try {
    await db.insert(activityLogs).values({
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      details: input.details ?? null,
    });
  } catch (err) {
    console.error("[activity] failed to log", input.action, err);
  }
}