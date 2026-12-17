// File: src/lib/tokens.ts
import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** Random URL-safe token. The raw value goes to the user; only its hash is stored. */
export function generateToken(bytes = 32) {
  return randomBytes(bytes).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function appUrl(path = "") {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}${path}`;
}