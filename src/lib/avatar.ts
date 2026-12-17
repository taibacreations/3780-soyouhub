// File: src/lib/avatar.ts
/** URL of a user's profile photo, or null when they have none. The version busts the browser cache after a change. */
export function avatarUrl(userId: string, updatedAt: Date | string | null | undefined) {
  if (!updatedAt) return null;
  const v = new Date(updatedAt).getTime();
  return `/api/avatars/${userId}?v=${v}`;
}

export const AVATAR_MAX_BYTES = 300 * 1024;
export const AVATAR_TYPES = ["image/webp", "image/jpeg", "image/png"] as const;