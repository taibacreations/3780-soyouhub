// File: src/lib/utils.ts
import type { Role } from "@/db/schema";

/** Cookie that remembers whether the sidebar is collapsed. */
export const SIDEBAR_COOKIE = "syh_sidebar";

export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  STAFF: "Staff",
  CLIENT: "Brand Client",
  HOST: "Host / Creator",
};

export const PLATFORM_LABELS = {
  TIKTOK_SHOP: "TikTok Shop",
  YOUTUBE: "YouTube",
} as const;

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function formatDate(d: Date | string | null | undefined, withTime = false) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function str(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

export function optional(formData: FormData, key: string) {
  const v = str(formData, key);
  return v === "" ? null : v;
}

const ACTION_LABELS: Record<string, string> = {
  "auth.login": "signed in",
  "auth.email_verified": "verified their email",
  "auth.password_reset": "reset their password",
  "auth.password_changed": "changed their password",
  "client.registered": "registered a brand",
  "client.created": "added a client",
  "client.updated": "updated a client",
  "client.approve": "approved a client",
  "client.reject": "rejected a client",
  "client.suspend": "suspended a client",
  "client.reactivate": "reactivated a client",
  "client.staff_assigned": "changed staff assignment",
  "shop.created": "added a shop",
  "shop.deleted": "removed a shop",
  "host.created": "added a host",
  "host.updated": "updated a host",
  "invite.sent": "sent an invite",
  "invite.resent": "resent an invite",
  "invite.revoked": "revoked an invite",
  "invite.accepted": "joined from an invite",
  "user.activated": "activated a user",
  "user.suspended": "suspended a user",
  "user.role_changed": "changed a team role",
  "user.avatar_updated": "updated their profile photo",
};

/** Plain-language description of an activity log entry. */
export function describeActivity(action: string, details?: Record<string, unknown> | null) {
  const base = ACTION_LABELS[action] ?? action;
  const subject = (details?.company ?? details?.name ?? details?.email) as string | undefined;
  return subject ? `${base}: ${subject}` : base;
}