import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, asc, eq, gt, inArray, lt, sql } from "drizzle-orm";
import { addEvent, cleanPhone, setStage, submitForm, toSource, type FormInput } from "@/lib/leads";
import { isLive } from "@/lib/offers";
import { emptyWorkspace, sampleLeads, slugify } from "@/lib/seed";
import { settingsOf, type Change, type ChangeResult, type PublicBusiness, type Saved } from "@/lib/sync";
import type { Lead, Workspace } from "@/lib/types";
import { withBusiness, type Db, type Tx } from "./db";
import { business, hit, lead, member } from "./schema";

const DAY = 86_400_000;
const hash = (text: string) => createHash("sha256").update(text).digest("hex");

export async function isMember(db: Db, userId: string, businessId: string) {
  const rows = await db.select({ role: member.role }).from(member).where(and(eq(member.userId, userId), eq(member.businessId, businessId)));
  return rows.length > 0;
}

async function read(tx: Tx, id: string): Promise<Saved> {
  const [b] = await tx.select().from(business).where(eq(business.id, id));
  const leads = await tx.select({ data: lead.data, version: lead.version }).from(lead).where(eq(lead.businessId, id)).orderBy(asc(lead.createdAt), asc(lead.id));
  return { workspace: { id, slug: b.slug, ...b.settings, leads: leads.map((l) => l.data) }, version: b.version, leadVersions: Object.fromEntries(leads.map((l) => [l.data.id, l.version])) };
}

export async function businessesOf(db: Db, userId: string): Promise<Saved[]> {
  const own = await db.select({ id: member.businessId }).from(member).where(eq(member.userId, userId)).orderBy(asc(member.createdAt));
  const list: Saved[] = [];
  for (const { id } of own) list.push(await withBusiness(db, id, (tx) => read(tx, id)));
  return list;
}

export const MAX_BUSINESSES = 20;

export async function createBusiness(db: Db, userId: string, name: string, sample: boolean): Promise<Saved | null> {
  const id = randomUUID();
  const base = slugify(name);
  const made = await db.transaction(async (tx) => {
    // One at a time for each person, so two fast clicks cannot pass the limit.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`);
    const own = await tx.select({ id: member.businessId }).from(member).where(eq(member.userId, userId));
    if (own.length >= MAX_BUSINESSES) return false;
    const settings = settingsOf(emptyWorkspace(id, name));
    let slug = base;
    // The web address must be different from every other business.
    while (!(await tx.insert(business).values({ id, slug, settings }).onConflictDoNothing({ target: business.slug }).returning({ id: business.id })).length) slug = `${base}-${randomBytes(3).toString("hex")}`;
    await tx.insert(member).values({ businessId: id, userId });
    if (sample) await tx.insert(lead).values(sampleLeads(randomUUID).map((l) => ({ id: l.id, businessId: id, phone: l.phone, data: l, createdAt: new Date(l.createdAt) })));
    return true;
  });
  return made ? withBusiness(db, id, (tx) => read(tx, id)) : null;
}

/** Saves only rows this browser saw last. Anything newer comes back, and the newer copy stays. */
export function saveChange(db: Db, change: Change): Promise<ChangeResult> {
  const { businessId } = change;
  return withBusiness(db, businessId, async (tx) => {
    // The lock puts saves and buyer forms for one business in a line.
    const [b] = await tx.select().from(business).where(eq(business.id, businessId)).for("update");
    const result: ChangeResult = { version: b.version, leadVersions: {}, newer: { leads: [] } };
    if (change.settings) {
      if (change.settings.version === b.version) {
        result.version = b.version + 1;
        await tx.update(business).set({ settings: change.settings.value, version: result.version }).where(eq(business.id, businessId));
      } else result.newer.settings = { value: b.settings, version: b.version };
    }
    if (change.removed.length) await tx.delete(lead).where(and(eq(lead.businessId, businessId), inArray(lead.id, change.removed)));
    for (const { value, version } of change.leads) {
      const row = { phone: value.phone, data: value };
      if (version === null) {
        const added = await tx.insert(lead).values({ id: value.id, businessId, ...row, createdAt: new Date(value.createdAt) }).onConflictDoNothing().returning({ id: lead.id });
        if (added.length) { result.leadVersions[value.id] = 1; continue; }
        // The same person is already in the list, for example from the web form a moment ago.
        const [same] = await tx.select().from(lead).where(and(eq(lead.businessId, businessId), eq(lead.phone, value.phone)));
        result.newer.leads.push({ id: value.id, value: null, version: 0 });
        if (same) result.newer.leads.push({ id: same.id, value: same.data, version: same.version });
        continue;
      }
      const saved = await tx.update(lead).set({ ...row, version: version + 1 }).where(and(eq(lead.businessId, businessId), eq(lead.id, value.id), eq(lead.version, version))).returning({ id: lead.id });
      if (saved.length) { result.leadVersions[value.id] = version + 1; continue; }
      const [kept] = await tx.select().from(lead).where(and(eq(lead.businessId, businessId), eq(lead.id, value.id)));
      result.newer.leads.push({ id: value.id, value: kept?.data ?? null, version: kept?.version ?? 0 });
    }
    return result;
  });
}

/* The public page. Nobody is logged in here, so it never sends back anything about other people. */

async function findLive(db: Db, slug: string) {
  const [b] = await db.select().from(business).where(eq(business.slug, slug));
  return b && isLive(b.settings) ? b : null;
}

export async function publicBusiness(db: Db, slug: string): Promise<PublicBusiness | null> {
  const b = await findLive(db, slug);
  if (!b) return null;
  const { business: about, features, lang, offer, edits, instant } = b.settings;
  return { slug, business: about, features, lang, offer, edits, instant };
}

/** False when there were too many. Old marks are cleaned up on the way. */
async function allow(db: Db, key: string, max: number, ms: number) {
  await db.delete(hit).where(lt(hit.at, new Date(Date.now() - DAY)));
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(hit).where(and(eq(hit.key, key), gt(hit.at, new Date(Date.now() - ms))));
  if (n >= max) return false;
  await db.insert(hit).values({ key });
  return true;
}

export type Sent = { ticket: string } | { problem: "closed" | "busy" };

export async function sendPublicForm(db: Db, slug: string, input: { form: FormInput; source: string | null; sawPrices: boolean }, ip: string): Promise<Sent> {
  const b = await findLive(db, slug);
  if (!b) return { problem: "closed" };
  if (!(await allow(db, hash(`${b.id} ${ip}`), 10, 600_000)) || !(await allow(db, b.id, 500, DAY))) return { problem: "busy" };
  const ticket = randomBytes(32).toString("hex");
  await withBusiness(db, b.id, async (tx) => {
    await tx.select({ id: business.id }).from(business).where(eq(business.id, b.id)).for("update");
    const phone = cleanPhone(input.form.phone)!;
    const [old] = await tx.select().from(lead).where(and(eq(lead.businessId, b.id), eq(lead.phone, phone)));
    const ws: Workspace = { id: b.id, slug, ...b.settings, leads: old ? [old.data] : [] };
    const { lead: person } = submitForm(ws, input.form, { source: toSource(input.source), sawPrices: input.sawPrices, id: randomUUID() });
    if (old) await tx.update(lead).set({ data: person, version: old.version + 1, ticket: hash(ticket) }).where(eq(lead.id, old.id));
    else await tx.insert(lead).values({ id: person.id, businessId: b.id, phone: person.phone, data: person, ticket: hash(ticket) });
  });
  return { ticket };
}

/** The buyer opened the visit times, or picked one. */
export async function redeemTicket(db: Db, slug: string, ticket: string, visitAt: string | null, now = new Date()): Promise<boolean> {
  const b = await findLive(db, slug);
  if (!b) return false;
  const at = visitAt && new Date(visitAt);
  if (at && (+at < +now || +at > +now + 8 * DAY)) return false;
  return withBusiness(db, b.id, async (tx) => {
    const [row] = await tx.select().from(lead).where(and(eq(lead.businessId, b.id), eq(lead.ticket, hash(ticket)))).for("update");
    // The team may have closed this person already. Then the page must not open them again.
    if (!row || row.data.stage === "won" || row.data.stage === "lost") return false;
    const data: Lead = structuredClone(row.data);
    addEvent(data, "clicked", now);
    if (at) setStage(data, "booked", { visitAt: at }, now);
    await tx.update(lead).set({ data, version: row.version + 1 }).where(eq(lead.id, row.id));
    return true;
  });
}
