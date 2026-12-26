import { bigint, boolean, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { Lead } from "@/lib/types";
import type { Settings } from "@/lib/sync";

const time = (name: string) => timestamp(name, { withTimezone: true });

/* Better Auth owns these five. Their columns must match its docs. */
export const user = pgTable("user", {
  id: text().primaryKey(), name: text().notNull(), email: text().notNull().unique(), emailVerified: boolean("email_verified").notNull().default(false),
  image: text(), createdAt: time("created_at").notNull().defaultNow(), updatedAt: time("updated_at").notNull().defaultNow(),
});
export const session = pgTable("session", {
  id: text().primaryKey(), token: text().notNull().unique(), userId: text("user_id").notNull(), expiresAt: time("expires_at").notNull(),
  ipAddress: text("ip_address"), userAgent: text("user_agent"), createdAt: time("created_at").notNull().defaultNow(), updatedAt: time("updated_at").notNull().defaultNow(),
});
export const account = pgTable("account", {
  id: text().primaryKey(), accountId: text("account_id").notNull(), providerId: text("provider_id").notNull(), userId: text("user_id").notNull(),
  accessToken: text("access_token"), refreshToken: text("refresh_token"), idToken: text("id_token"),
  accessTokenExpiresAt: time("access_token_expires_at"), refreshTokenExpiresAt: time("refresh_token_expires_at"),
  scope: text(), password: text(), createdAt: time("created_at").notNull().defaultNow(), updatedAt: time("updated_at").notNull().defaultNow(),
});
export const verification = pgTable("verification", {
  id: text().primaryKey(), identifier: text().notNull(), value: text().notNull(), expiresAt: time("expires_at").notNull(),
  createdAt: time("created_at").notNull().defaultNow(), updatedAt: time("updated_at").notNull().defaultNow(),
});
export const rateLimit = pgTable("rate_limit", {
  id: text().primaryKey(), key: text().notNull().unique(), count: integer().notNull(), lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* Ours */
export const business = pgTable("business", {
  id: uuid().primaryKey(), slug: text().notNull().unique(), settings: jsonb().$type<Settings>().notNull(),
  version: integer().notNull().default(1), createdAt: time("created_at").notNull().defaultNow(),
});
export const member = pgTable("member", { businessId: uuid("business_id").notNull(), userId: text("user_id").notNull(), role: text().notNull().default("owner"), createdAt: time("created_at").notNull().defaultNow() });
export const lead = pgTable("lead", {
  id: uuid().primaryKey(), businessId: uuid("business_id").notNull(), phone: text().notNull(), data: jsonb().$type<Lead>().notNull(),
  version: integer().notNull().default(1),
  /** Lets one buyer finish their own booking. Only its hash is kept. */
  ticket: text(), createdAt: time("created_at").notNull().defaultNow(),
});
export const hit = pgTable("hit", { key: text().notNull(), at: time("at").notNull().defaultNow() });
/** Made by the app itself. Businesses can never read it. */
export const appSecret = pgTable("app_secret", { name: text().primaryKey(), value: text().notNull() });
