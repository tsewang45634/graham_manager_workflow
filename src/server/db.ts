import "server-only";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { MIGRATIONS } from "./migrations";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
/** Runs plain SQL that may hold more than one statement. */
type Run = (text: string) => Promise<{ rows: Record<string, unknown>[] }>;

export const DATA_DIR = join(/* turbopackIgnore: true */ process.cwd(), ".data");
/** Databases added inside Vercel set one of these names. */
const databaseUrl = () => process.env.DATABASE_URL || process.env.POSTGRES_URL;
/** On Vercel nothing can be kept in a folder. */
const onVercel = () => Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
/** No address means the database is a folder on this computer. */
export const isLocal = () => !databaseUrl() && !onVercel();
export class NoDatabase extends Error {}

/** The local database breaks if two copies of the app open it together. */
function claimFolder() {
  mkdirSync(DATA_DIR, { recursive: true });
  const file = join(DATA_DIR, "running");
  const pid = existsSync(file) ? Number(readFileSync(file, "utf8")) : 0;
  if (pid && pid !== process.pid) {
    let alive = true;
    try { process.kill(pid, 0); } catch (e) { alive = (e as NodeJS.ErrnoException).code === "EPERM"; }
    if (alive) throw new Error(`Grahak Manager is already running in another Terminal window (process ${pid}). Stop that one first with Ctrl+C. If it is not running, delete the file .data/running.`);
  }
  writeFileSync(file, String(process.pid));
}

async function connect(): Promise<Db> {
  if (isLocal()) {
    claimFolder();
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const client = await PGlite.create(join(DATA_DIR, "db"));
    await migrate(async (text) => ({ rows: (await client.exec(text)).at(-1)?.rows ?? [] }));
    return drizzle(client, { schema }) as unknown as Db;
  }
  if (!databaseUrl()) throw new NoDatabase("No online database is connected. Add one, so DATABASE_URL is set, then deploy again.");
  const { Pool } = await import("pg");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const pool = new Pool({ connectionString: databaseUrl(), max: 5 });
  pool.on("error", (e) => console.error("Database connection lost:", e.message));
  const client = await pool.connect();
  try {
    await migrate((text) => client.query(text));
  } finally { client.release(); }
  return drizzle(pool, { schema }) as unknown as Db;
}

/** All in one transaction, so a failed change leaves nothing half done. The lock lets only one server change the tables. */
export async function migrate(run: Run) {
  await run("begin; select pg_advisory_xact_lock(727274)");
  try {
    await run("create table if not exists migration (id text primary key, at timestamptz not null default now())");
    const done = new Set((await run("select id from migration")).rows.map((r) => r.id));
    for (const m of MIGRATIONS) if (!done.has(m.id)) await run(`${m.sql}; insert into migration (id) values ('${m.id}')`);
    await run("commit");
  } catch (e) {
    await run("rollback");
    throw e;
  }
}

// Kept on globalThis, because the dev server loads this file again after each change.
const store = globalThis as unknown as { grahakDb?: Promise<Db> };
export function getDb(): Promise<Db> {
  store.grahakDb ??= connect().catch((e) => { store.grahakDb = undefined; throw e; });
  return store.grahakDb;
}

/** Everything inside sees only this one business. Check that the person may open it first. */
export function withBusiness<T>(db: Db, businessId: string, work: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.business_id', ${businessId}, true)`);
    await tx.execute(sql`set local role grahak_app`);
    return work(tx);
  });
}
