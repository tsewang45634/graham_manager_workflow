import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { sampleLeads } from "@/lib/seed";
import { diff, type Saved } from "@/lib/sync";
import type { Workspace } from "@/lib/types";
import { businessesOf, createBusiness, isMember, publicBusiness, redeemTicket, saveChange, sendPublicForm } from "./businesses";
import { migrate, withBusiness, type Db } from "./db";
import { business, lead, user } from "./schema";
import { changeSchema } from "./validate";

let db: Db;
beforeAll(async () => {
  const client = await PGlite.create();
  const run = async (text: string) => ({ rows: (await client.exec(text)).at(-1)?.rows ?? [] });
  await migrate(run);
  await migrate(run); // A second start must change nothing.
  db = drizzle(client) as unknown as Db;
  await db.insert(user).values([{ id: "asha", name: "Asha", email: "asha@example.com" }, { id: "ram", name: "Ram", email: "ram@example.com" }]);
});

const form = { name: "Test Buyer", phone: "9811111111", want: "Buy", when: "soon", agree: true } as const;
const edit = (s: Saved, fn: (w: Workspace) => void) => { const w = structuredClone(s.workspace); fn(w); return diff(s, w)!; };
const open = async (name: string) => {
  const made = (await createBusiness(db, "asha", name, false))!;
  await saveChange(db, edit(made, (w) => { w.approved = { page: true, ad: true, reel: true }; }));
  return made.workspace;
};
const load = async (id: string) => (await businessesOf(db, "asha")).find((b) => b.workspace.id === id)!;

describe("one business never sees another", () => {
  it("gives each person only their own businesses", async () => {
    const a = (await createBusiness(db, "asha", "Asha Homes", true))!, b = (await createBusiness(db, "ram", "Ram Homes", false))!;
    expect((await businessesOf(db, "ram")).map((x) => x.workspace.slug)).toEqual(["ram-homes"]);
    expect(await isMember(db, "ram", a.workspace.id)).toBe(false);
    expect(await isMember(db, "ram", b.workspace.id)).toBe(true);
  });
  it("the database itself hides and protects other rows", async () => {
    const mine = (await createBusiness(db, "ram", "Mine", false))!, other = (await createBusiness(db, "asha", "Other", true))!;
    await withBusiness(db, mine.workspace.id, async (tx) => {
      expect(await tx.select().from(lead)).toHaveLength(0);
      expect(await tx.select().from(business)).toHaveLength(1);
      await tx.delete(lead);
    });
    const [person] = sampleLeads(randomUUID);
    await expect(withBusiness(db, mine.workspace.id, (tx) => tx.insert(lead).values({ id: person.id, businessId: other.workspace.id, phone: "x", data: person }))).rejects.toThrow();
    await expect(withBusiness(db, mine.workspace.id, (tx) => tx.execute(sql`select * from "user"`))).rejects.toThrow();
    expect((await load(other.workspace.id)).workspace.leads).toHaveLength(other.workspace.leads.length);
  });
  it("cannot take over a lead by sending its id to another business", async () => {
    const mine = (await createBusiness(db, "ram", "Taker", false))!, other = (await createBusiness(db, "asha", "Victim", true))!;
    const target = other.workspace.leads[0];
    for (const version of [1, null]) await saveChange(db, { businessId: mine.workspace.id, leads: [{ value: { ...target, name: "Stolen" }, version }], removed: [other.workspace.leads[1].id] });
    expect((await load(other.workspace.id)).workspace.leads.map((l) => l.name)).toEqual(other.workspace.leads.map((l) => l.name));
  });
  it("gives two businesses with one name different addresses", async () => {
    const [a, b] = [await createBusiness(db, "asha", "Same", false), await createBusiness(db, "ram", "Same", false)];
    expect(a!.workspace.slug).toBe("same");
    expect(b!.workspace.slug).toMatch(/^same-[a-f0-9]{6}$/);
  });
});

describe("saving", () => {
  it("keeps the sample people, and everything passes the checks on the way in", async () => {
    const s = (await createBusiness(db, "asha", "Checks", true))!;
    const change = edit(s, (w) => { w.lang = "ne"; w.leads.forEach((l) => l.notes.push({ at: new Date().toISOString(), text: "Hi" })); });
    expect(changeSchema.parse(JSON.parse(JSON.stringify(change))).leads).toHaveLength(22);
    const result = await saveChange(db, change);
    expect(result.newer).toEqual({ leads: [] });
    const now = await load(s.workspace.id);
    expect(now.workspace.lang).toBe("ne");
    expect(now.workspace.leads.every((l) => l.notes.length === 1)).toBe(true);
  });
  it("never overwrites newer work, and sends it back", async () => {
    const s = (await createBusiness(db, "asha", "Two tabs", true))!, id = s.workspace.leads[0].id;
    await saveChange(db, edit(s, (w) => { w.leads[0].name = "First"; w.offer = 1; }));
    const late = await saveChange(db, edit(s, (w) => { w.leads[0].name = "Late"; w.leads[1].name = "Fine"; w.offer = 2; }));
    expect(late.newer.leads).toMatchObject([{ id, value: { name: "First" }, version: 2 }]);
    expect(late.newer.settings).toMatchObject({ value: { offer: 1 }, version: 2 });
    expect((await load(s.workspace.id)).workspace.leads.slice(0, 2).map((l) => l.name).sort()).toEqual(["Fine", "First"]);
  });
  it("keeps one person for one number, and can delete", async () => {
    const s = (await createBusiness(db, "asha", "Numbers", false))!;
    const [a, b] = sampleLeads(randomUUID).map((l) => ({ ...l, phone: "9822222222" }));
    await saveChange(db, { businessId: s.workspace.id, leads: [{ value: a, version: null }], removed: [] });
    const again = await saveChange(db, { businessId: s.workspace.id, leads: [{ value: b, version: null }], removed: [] });
    expect(again.newer.leads.map((l) => [l.id, !!l.value])).toEqual([[b.id, false], [a.id, true]]);
    await saveChange(db, { businessId: s.workspace.id, leads: [], removed: [a.id] });
    expect((await load(s.workspace.id)).workspace.leads).toHaveLength(0);
  });
});

describe("the public page", () => {
  it("stays closed until the owner approves everything, and shows no private data", async () => {
    const closed = (await createBusiness(db, "asha", "Closed", true))!;
    expect(await publicBusiness(db, closed.workspace.slug)).toBeNull();
    expect(await sendPublicForm(db, closed.workspace.slug, { form, source: null, sawPrices: false }, "ip")).toEqual({ problem: "closed" });
    const { slug } = await open("Open");
    expect(Object.keys((await publicBusiness(db, slug))!).sort()).toEqual(["business", "edits", "features", "instant", "lang", "offer", "slug"]);
  });
  it("saves the person, books with the ticket only, and does not double them", async () => {
    const { id, slug } = await open("Booking");
    const soon = new Date(Date.now() + 86_400_000).toISOString();
    const sent = await sendPublicForm(db, slug, { form, source: "google", sawPrices: true }, "ip");
    if (!("ticket" in sent)) throw new Error(sent.problem);
    expect(await redeemTicket(db, slug, "0".repeat(64), soon)).toBe(false);
    expect(await redeemTicket(db, slug, sent.ticket, new Date(Date.now() - 1000).toISOString())).toBe(false);
    expect(await redeemTicket(db, slug, sent.ticket, soon)).toBe(true);
    expect((await load(id)).workspace.leads).toMatchObject([{ name: "Test Buyer", source: "google", stage: "booked", visit: { at: soon } }]);
    await sendPublicForm(db, slug, { form: { ...form, phone: "+977 981-1111111" }, source: null, sawPrices: false }, "ip");
    expect((await load(id)).workspace.leads).toHaveLength(1);
    expect(await redeemTicket(db, slug, sent.ticket, soon)).toBe(false); // An old ticket stops working.
  });
  it("stops one computer from sending too many", async () => {
    const { slug } = await open("Busy");
    const send = (ip: string) => sendPublicForm(db, slug, { form, source: null, sawPrices: false }, ip);
    for (let i = 0; i < 10; i++) expect(await send("same")).toHaveProperty("ticket");
    expect(await send("same")).toEqual({ problem: "busy" });
    expect(await send("other")).toHaveProperty("ticket");
  });
});
