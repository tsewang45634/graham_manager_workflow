import { describe, expect, it } from "vitest";
import { addByHand, addEvent, advice, checkForm, cleanPhone, fillTemplate, followUpPlan, latestActivity, realPhone, report, setStage, submitForm, toCsv, type FormInput } from "./leads";
import { bandOf, scoreOf } from "./scoring";
import { nextSetupStep } from "./offers";
import { emptyWorkspace, seedState } from "./seed";
import type { EventType, Lead } from "./types";

const now = new Date("2026-06-10T06:00:00Z");
const form: FormInput = { name: "Test Buyer", phone: "9800000000", want: "Buy", when: "soon", agree: true };
const lead = (...types: EventType[]) => ({ events: types.map((type) => ({ type, at: "" })) });
const send = (ws = emptyWorkspace("a", "Test Homes", []), f: Partial<FormInput> = {}) => ({ ws, ...submitForm(ws, { ...form, ...f }, { source: "facebook", sawPrices: false, id: "x" + ws.leads.length, now }) });

describe("scoring", () => {
  it("uses the agreed bands", () => {
    expect(bandOf(lead("prices", "opened"))).toBe("Cold"); // 20
    expect(bandOf(lead("form", "match"))).toBe("Warm"); // 25
    expect(bandOf(lead("form", "match", "clicked"))).toBe("Warm"); // 45
    expect(bandOf(lead("form", "replied", "clicked"))).toBe("Hot"); // 50
  });
  it("never goes under zero, and a booked visit is always Hot", () => {
    expect(scoreOf(lead("form", "bounced"))).toBe(0);
    expect(bandOf(lead("booked", "bounced"))).toBe("Hot");
  });
});

describe("adding a person by hand", () => {
  const input = { name: "Hand Made", phone: "9811111111", want: "Rent", bedrooms: 2, source: "referral", soon: true, talked: true } as const;
  it("scores what the owner ticked, and does not add a number twice", () => {
    const ws = emptyWorkspace("a", "Test Homes", []);
    const first = addByHand(ws, input, "one", now);
    if ("problem" in first) throw new Error(first.problem);
    expect([scoreOf(first.lead), bandOf(first.lead), first.lead.stage]).toEqual([35, "Warm", "contacted"]);
    expect(addByHand(ws, { ...input, name: "Other" }, "two", now)).toMatchObject({ known: true, lead: { name: "Hand Made" } });
    expect(ws.leads).toHaveLength(1);
    expect(latestActivity(ws.leads, 5)[0].event.type).toBe("replied");
  });
  it("asks for a name and a real number", () => {
    const ws = emptyWorkspace("a", "Test Homes", []);
    expect(addByHand(ws, { ...input, name: " " }, "one", now)).toHaveProperty("problem");
    expect(addByHand(ws, { ...input, phone: "123" }, "one", now)).toHaveProperty("problem");
    expect(ws.leads).toHaveLength(0);
  });
});

describe("form", () => {
  it("checks the phone number", () => {
    expect(cleanPhone("+977 980-0000000")).toBe("9800000000");
    expect(cleanPhone("9770000000")).toBe("9770000000");
    expect(cleanPhone("12345")).toBeNull();
    expect(checkForm({ ...form, agree: false })).toMatch(/tick/);
  });
  it("updates a known number and does not make a second lead", () => {
    const { ws } = send();
    const again = send(ws, { name: "New Name", when: "looking" });
    expect(again.known).toBe(true);
    expect(ws.leads).toHaveLength(1);
    expect(ws.leads[0].name).toBe("New Name");
    expect(scoreOf(ws.leads[0])).toBe(30);
  });
  it("opens a lost lead again", () => {
    const { ws, lead: l } = send();
    setStage(l, "lost", { reason: "Not ready yet" });
    send(ws);
    expect(l.stage).toBe("contacted");
    expect(l.lostReason).toBeNull();
  });
});

describe("stages", () => {
  it("needs a time to book and a reason to lose", () => {
    const { lead: l } = send();
    expect(() => setStage(l, "booked")).toThrow();
    expect(() => setStage(l, "lost")).toThrow();
  });
  it("is not Hot from a visit that was cancelled", () => {
    const { lead: l } = send();
    setStage(l, "booked", { visitAt: now });
    expect(bandOf(l)).toBe("Hot");
    setStage(l, "contacted");
    expect(l.visit).toBeNull();
    expect(bandOf(l)).toBe("Warm");
  });
});

describe("follow-ups", () => {
  const rules = emptyWorkspace("a", "A", []).followUps;
  it("sends by day and skips rules that are off", () => {
    const { lead: l } = send();
    const plan = followUpPlan(l, rules.map((r) => ({ ...r, on: r.day !== 1 })), new Date(+now + 4 * 86_400_000));
    expect(plan.status === "running" && plan.steps.map((s) => [s.rule.day, s.sent])).toEqual([[3, true], [7, false], [30, false]]);
  });
  it("stops when the person replies", () => {
    const { lead: l } = send();
    addEvent(l, "replied");
    expect(followUpPlan(l, rules, now).status).toBe("stopped");
  });
  it("fills in names and leaves unknown words alone", () => {
    expect(fillTemplate("Hi {name} {other} {toString}", { name: "Asha" })).toBe("Hi Asha {other} {toString}");
  });
});

describe("workspaces, reports and export", () => {
  it("keeps the leads of each business apart", () => {
    const state = seedState(now);
    const other = emptyWorkspace("b", "Other Homes", state.workspaces);
    const before = state.workspaces[0].leads.length;
    send(other);
    expect(state.workspaces[0].leads).toHaveLength(before);
    expect(other.leads).toHaveLength(1);
  });
  it("gives each business its own link", () => {
    const a = emptyWorkspace("a", "Same Name", []);
    expect(a.slug).toBe("same-name");
    expect(emptyWorkspace("b", "Same Name", [a]).slug).toBe("same-name-2");
    expect(emptyWorkspace("c", "घर", []).slug).toBe("business");
  });
  it("works with no leads, and with sample leads", () => {
    expect(report([])).toMatchObject({ total: 0, best: null });
    const r = report(seedState(now).workspaces[0].leads);
    expect(r.total).toBeGreaterThanOrEqual(r.engaged);
    expect(r.engaged).toBeGreaterThanOrEqual(r.booked);
    expect(r.booked).toBeGreaterThanOrEqual(r.won);
    expect(r.best!.perVisit!).toBeLessThan(r.worst!.perVisit!);
  });
  it("makes spreadsheet formulas safe", () => {
    const { lead: l } = send(undefined, { name: '=HYPERLINK("x")' });
    expect(toCsv([l as Lead])).toContain(`"'=HYPERLINK(""x"")"`);
  });
});

describe("guidance", () => {
  it("says what to do with a lead", () => {
    const { lead: l } = send();
    expect(advice(l)).toMatch(/We send messages/);
    addEvent(l, "clicked");
    expect(advice(l)).toBe("Call them now");
    setStage(l, "booked", { visitAt: now });
    expect(advice(l)).toMatch(/visit/);
  });
  it("walks the owner through set up in order", () => {
    const ws = emptyWorkspace("a", "A", []);
    expect(nextSetupStep(ws)).toBe("setup");
    ws.done = { setup: true };
    expect(nextSetupStep(ws)).toBe("offer");
    ws.done.offer = true;
    expect(nextSetupStep(ws)).toBe("marketing");
    ws.approved = { page: true, ad: true, reel: true };
    expect(nextSetupStep(ws)).toBe("live");
  });
  it("never offers to call a made-up number", () => {
    expect(realPhone({ phone: "98XXXXXX10" })).toBeNull();
    expect(realPhone({ phone: "9800000000" })).toBeNull();
    expect(realPhone({ phone: "9811111111" })).toBe("9811111111");
  });
});
