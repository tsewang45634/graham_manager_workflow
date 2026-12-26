import "server-only";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { DATA_DIR, getDb, isLocal } from "./db";
import * as schema from "./schema";

/** Signs the login cookies. Made once, then kept in .data on your own computer, or in the database online. */
async function secret() {
  if (process.env.BETTER_AUTH_SECRET) return process.env.BETTER_AUTH_SECRET;
  if (!isLocal()) {
    const db = await getDb();
    // Two servers may start together. The first one wins, and both read the same value.
    await db.insert(schema.appSecret).values({ name: "login", value: randomBytes(32).toString("hex") }).onConflictDoNothing();
    return (await db.select().from(schema.appSecret).where(eq(schema.appSecret.name, "login")))[0].value;
  }
  const file = join(DATA_DIR, "secret");
  if (!existsSync(file)) {
    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(file, randomBytes(32).toString("hex"), { mode: 0o600 });
  }
  return readFileSync(file, "utf8").trim();
}

function address() {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (!isLocal()) throw new Error("Set BETTER_AUTH_URL to the web address of the app, like https://example.com");
  return { allowedHosts: ["localhost:*", "127.0.0.1:*", "192.168.*:*", "10.*:*"], protocol: "http" as const };
}

/** Vercel gives one app many addresses, and only sends us requests for those. So the address the person opened is ours. */
function vercelOrigins(request?: Request) {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL && request?.headers.get("host");
  return host ? [`https://${host}`] : [];
}

async function create() {
  return betterAuth({
    appName: "Grahak Manager",
    secret: await secret(),
    // Online there is one fixed address, so nobody can point a password link somewhere else.
    baseURL: address(),
    trustedOrigins: vercelOrigins,
    database: drizzleAdapter(await getDb(), { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        // Email is not connected yet. On your own computer the link goes to the Terminal. Online it must never reach the logs.
        if (isLocal()) console.log(`\nNew password link for ${user.email}:\n${url}\n`);
        else console.error("Someone asked for a new password, but email is not connected yet.");
      },
    },
    rateLimit: { enabled: true, storage: "database" },
    telemetry: { enabled: false },
  });
}

const store = globalThis as unknown as { grahakAuth?: ReturnType<typeof create> };
export function getAuth() {
  store.grahakAuth ??= create().catch((e) => { store.grahakAuth = undefined; throw e; });
  return store.grahakAuth;
}

export async function getUser(request: Request) {
  const found = await (await getAuth()).api.getSession({ headers: request.headers });
  return found?.user ?? null;
}
