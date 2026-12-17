// File: src/db/schema.ts
import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  jsonb,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ---------- Enums ----------
export const roleEnum = pgEnum("role", ["SUPER_ADMIN", "STAFF", "CLIENT", "HOST"]);
export const userStatusEnum = pgEnum("user_status", ["PENDING", "ACTIVE", "SUSPENDED"]);
export const clientStatusEnum = pgEnum("client_status", ["PENDING", "ACTIVE", "SUSPENDED", "REJECTED"]);
export const platformEnum = pgEnum("platform", ["TIKTOK_SHOP", "YOUTUBE"]);
export const shopStatusEnum = pgEnum("shop_status", ["NOT_CONNECTED", "CONNECTED", "ERROR", "DISCONNECTED"]);
export const hostStatusEnum = pgEnum("host_status", ["ACTIVE", "INACTIVE"]);
export const tokenTypeEnum = pgEnum("token_type", ["VERIFY_EMAIL", "RESET_PASSWORD", "INVITE"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

// ---------- Clients (brands) ----------
export const clients = pgTable(
  "clients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyName: text("company_name").notNull(),
    contactName: text("contact_name"),
    email: text("email").notNull(),
    phone: text("phone"),
    website: text("website"),
    country: text("country"),
    notes: text("notes"),
    status: clientStatusEnum("status").notNull().default("PENDING"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    approvedById: uuid("approved_by_id"),
    ...timestamps,
  },
  (t) => [index("clients_status_idx").on(t.status)],
);

// ---------- Users ----------
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    phone: text("phone"),
    passwordHash: text("password_hash"),
    role: roleEnum("role").notNull(),
    status: userStatusEnum("status").notNull().default("PENDING"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    // Set for CLIENT users (the brand they belong to)
    clientId: uuid("client_id").references(() => clients.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [uniqueIndex("users_email_unique").on(t.email), index("users_client_idx").on(t.clientId)],
);

// ---------- Profile photos (kept apart so user queries stay light) ----------
export const userAvatars = pgTable("user_avatars", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  mimeType: text("mime_type").notNull(),
  // Base64 image data, resized to 256x256 in the browser before upload
  data: text("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Sessions ----------
export const sessions = pgTable(
  "sessions",
  {
    // sha256 hash of the cookie token (raw token is never stored)
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    ip: text("ip"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

// ---------- One-time tokens (verify email, reset password, invites) ----------
export const authTokens = pgTable(
  "auth_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: tokenTypeEnum("type").notNull(),
    tokenHash: text("token_hash").notNull(),
    email: text("email").notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    // Invite details
    role: roleEnum("role"),
    clientId: uuid("client_id").references(() => clients.id, { onDelete: "cascade" }),
    hostId: uuid("host_id"),
    invitedById: uuid("invited_by_id"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("auth_tokens_hash_unique").on(t.tokenHash), index("auth_tokens_email_idx").on(t.email)],
);

// ---------- Staff <-> Client assignments ----------
export const staffAssignments = pgTable(
  "staff_assignments",
  {
    staffId: uuid("staff_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.staffId, t.clientId] })],
);

// ---------- Shops / Channels (TikTok Shop, YouTube) ----------
export const shops = pgTable(
  "shops",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    platform: platformEnum("platform").notNull(),
    name: text("name").notNull(),
    url: text("url"),
    region: text("region"),
    // Filled in Milestone 2 when the account is connected via OAuth
    externalId: text("external_id"),
    status: shopStatusEnum("status").notNull().default("NOT_CONNECTED"),
    connectedAt: timestamp("connected_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("shops_client_idx").on(t.clientId)],
);

// ---------- Hosts / Creators ----------
export const hosts = pgTable(
  "hosts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Optional login account for the host
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    displayName: text("display_name").notNull(),
    email: text("email"),
    phone: text("phone"),
    tiktokHandle: text("tiktok_handle"),
    youtubeHandle: text("youtube_handle"),
    notes: text("notes"),
    status: hostStatusEnum("status").notNull().default("ACTIVE"),
    ...timestamps,
  },
  (t) => [uniqueIndex("hosts_user_unique").on(t.userId)],
);

export const hostClients = pgTable(
  "host_clients",
  {
    hostId: uuid("host_id")
      .notNull()
      .references(() => hosts.id, { onDelete: "cascade" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.hostId, t.clientId] })],
);

// ---------- Activity log ----------
export const activityLogs = pgTable(
  "activity_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    details: jsonb("details").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("activity_created_idx").on(t.createdAt)],
);

// ---------- Relations ----------
export const clientsRelations = relations(clients, ({ many }) => ({
  users: many(users),
  shops: many(shops),
  staff: many(staffAssignments),
  hosts: many(hostClients),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  client: one(clients, { fields: [users.clientId], references: [clients.id] }),
  avatar: one(userAvatars, { fields: [users.id], references: [userAvatars.userId] }),
  assignments: many(staffAssignments),
}));

export const userAvatarsRelations = relations(userAvatars, ({ one }) => ({
  user: one(users, { fields: [userAvatars.userId], references: [users.id] }),
}));

export const staffAssignmentsRelations = relations(staffAssignments, ({ one }) => ({
  staff: one(users, { fields: [staffAssignments.staffId], references: [users.id] }),
  client: one(clients, { fields: [staffAssignments.clientId], references: [clients.id] }),
}));

export const shopsRelations = relations(shops, ({ one }) => ({
  client: one(clients, { fields: [shops.clientId], references: [clients.id] }),
}));

export const hostsRelations = relations(hosts, ({ one, many }) => ({
  user: one(users, { fields: [hosts.userId], references: [users.id] }),
  clients: many(hostClients),
}));

export const hostClientsRelations = relations(hostClients, ({ one }) => ({
  host: one(hosts, { fields: [hostClients.hostId], references: [hosts.id] }),
  client: one(clients, { fields: [hostClients.clientId], references: [clients.id] }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  actor: one(users, { fields: [activityLogs.actorId], references: [users.id] }),
}));

export type Role = (typeof roleEnum.enumValues)[number];
export type User = typeof users.$inferSelect;
export type Client = typeof clients.$inferSelect;
export type Shop = typeof shops.$inferSelect;
export type Host = typeof hosts.$inferSelect;