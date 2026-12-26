import { bandOf, has, isOpen, scoreOf } from "./scoring";
import type { EventType, FollowUp, Lead, Source, Stage, Want, Workspace } from "./types";

export const LOST_REASONS = ["Price too high", "Bank loan refused", "Chose another place", "Not ready yet", "Cannot reach them"];
export const ONBOARDING = ["Agreement signed", "Deposit received", "Papers collected", "Keys handed over", "Asked for a review and a referral"];
export const STAGES: { id: Stage; label: string }[] = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Talked" },
  { id: "booked", label: "Visit booked" },
  { id: "won", label: "Said yes" },
  { id: "lost", label: "Said no" },
];
/** Ad spend is sample data until real ad accounts are connected. */
export const SOURCES: { id: Source; label: string; spend: number }[] = [
  { id: "facebook", label: "Facebook ad", spend: 14400 },
  { id: "instagram", label: "Instagram reel", spend: 9600 },
  { id: "google", label: "Google search", spend: 8000 },
  { id: "referral", label: "A friend", spend: 0 },
  { id: "direct", label: "Other", spend: 0 },
];
export const sourceLabel = (id: Source) => SOURCES.find((s) => s.id === id)!.label;
export const toSource = (value: string | null): Source => SOURCES.find((s) => s.id === value)?.id ?? "direct";

const DAY = 86_400_000;

export interface FormInput { name: string; phone: string; want: Want; when: "soon" | "later" | "looking"; agree: boolean }

/** Nepali mobile numbers: 10 digits starting with 9, with or without +977. */
export function cleanPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "").replace(/^977(?=\d{10}$)/, "");
  return /^9\d{9}$/.test(digits) ? digits : null;
}

export function checkForm(f: FormInput): string | null {
  if (!f.name.trim()) return "Please write your name.";
  if (!cleanPhone(f.phone)) return "Please check the number. It needs 10 digits and starts with 9.";
  if (!f.agree) return "Please tick the box so we can reply on WhatsApp.";
  return null;
}

export function addEvent(lead: Lead, type: EventType, now = new Date()) {
  if (!has(lead, type)) lead.events.push({ type, at: now.toISOString() });
}

export function setStage(lead: Lead, stage: Stage, extra: { visitAt?: Date; reason?: string } = {}, now = new Date()) {
  if (stage === "booked") {
    if (!extra.visitAt) throw new Error("A booked visit needs a time");
    lead.visit = { at: extra.visitAt.toISOString(), missed: false };
    addEvent(lead, "booked", now);
  } else {
    // Moving a lead back cancels the visit, so it must not stay Hot because of it.
    if (stage === "new" || stage === "contacted") lead.events = lead.events.filter((e) => e.type !== "booked");
    lead.visit = null;
  }
  if (stage === "lost" && !extra.reason) throw new Error("A lost lead needs a reason");
  lead.lostReason = stage === "lost" ? extra.reason! : null;
  lead.stage = stage;
}

function blankLead(id: string, phone: string, want: Want, source: Source, now: Date): Lead {
  return {
    id, name: "", phone, want, bedrooms: 0, source, createdAt: now.toISOString(),
    stage: "new", events: [], visit: null, lostReason: null, onboarding: ONBOARDING.map(() => false), notes: [],
  };
}

export interface HandInput { name: string; phone: string; want: Want; bedrooms: number; source: Source; soon: boolean; talked: boolean }

/** A person the owner types in, for example after a phone call. A known number is not added twice. */
export function addByHand(ws: Workspace, input: HandInput, id: string, now = new Date()): { lead: Lead; known: boolean } | { problem: string } {
  const phone = cleanPhone(input.phone);
  if (!input.name.trim()) return { problem: "Please write the name." };
  if (!phone) return { problem: "Please check the number. It needs 10 digits and starts with 9." };
  const old = ws.leads.find((l) => l.phone === phone);
  if (old) return { lead: old, known: true };
  const lead = { ...blankLead(id, phone, input.want, input.source, now), name: input.name.trim(), bedrooms: input.bedrooms };
  if (input.soon) addEvent(lead, "match", now);
  if (input.talked) { addEvent(lead, "replied", now); lead.stage = "contacted"; }
  ws.leads.push(lead);
  return { lead, known: false };
}

/** The newest thing that happened with each person. */
export const latestActivity = (leads: Lead[], count: number) =>
  leads.flatMap((lead) => { const event = lead.events.at(-1); return event ? [{ lead, event }] : []; })
    .sort((a, b) => +new Date(b.event.at) - +new Date(a.event.at)).slice(0, count);

/** Saves a form. The same phone number updates the lead it already has. */
export function submitForm(ws: Workspace, form: FormInput, opts: { source: Source; sawPrices: boolean; id: string; now?: Date }) {
  const problem = checkForm(form);
  if (problem) throw new Error(problem);
  const now = opts.now ?? new Date();
  const phone = cleanPhone(form.phone)!;
  let lead = ws.leads.find((l) => l.phone === phone);
  const known = !!lead;
  if (!lead) {
    lead = blankLead(opts.id, phone, form.want, opts.source, now);
    ws.leads.push(lead);
    addEvent(lead, "form", now);
  } else if (!isOpen(lead)) {
    setStage(lead, "contacted", {}, now);
  }
  lead.name = form.name.trim();
  lead.want = form.want;
  lead.bedrooms = form.want === "Buy" ? 3 : 2;
  if (form.when === "soon") addEvent(lead, "match", now);
  if (opts.sawPrices) addEvent(lead, "prices", now);
  addEvent(lead, "opened", now);
  return { lead, known };
}

export function addNote(lead: Lead, text: string, now = new Date()) {
  lead.notes.push({ at: now.toISOString(), text });
  if (lead.stage === "new") lead.stage = "contacted";
}

export function markMissed(lead: Lead) {
  if (!lead.visit) return;
  const at = new Date(lead.visit.at);
  at.setDate(at.getDate() + 2);
  lead.visit = { at: at.toISOString(), missed: true };
}

export type Plan = { status: "stopped" | "failed"; why: string } | { status: "running"; steps: { rule: FollowUp; at: Date; sent: boolean }[] };

/** Follow-ups stop as soon as a person replies, clicks, books or is closed. */
export function followUpPlan(lead: Lead, rules: FollowUp[], now = new Date()): Plan {
  if (!isOpen(lead)) return { status: "stopped", why: lead.stage === "won" ? "They became a customer" : "Only monthly messages now" };
  if (has(lead, "booked")) return { status: "stopped", why: "They booked a visit" };
  if (has(lead, "replied")) return { status: "stopped", why: "They replied, so a person takes over" };
  if (has(lead, "clicked")) return { status: "stopped", why: "They opened the booking link" };
  if (has(lead, "bounced")) return { status: "failed", why: "Your team was told to check the contact" };
  const start = +new Date(lead.createdAt);
  return { status: "running", steps: rules.filter((r) => r.on).map((rule) => { const at = new Date(start + rule.day * DAY); return { rule, at, sent: at <= now }; }) };
}

export const fillTemplate = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (all, key: string) => (Object.hasOwn(values, key) ? values[key] : all));

export const byPriority = (a: Lead, b: Lead) => scoreOf(b) - scoreOf(a) || +new Date(b.createdAt) - +new Date(a.createdAt);

export function report(leads: Lead[]) {
  const booked = (l: Lead) => has(l, "booked") || l.stage === "won";
  const sources = SOURCES.map((s) => {
    const own = leads.filter((l) => l.source === s.id);
    const visits = own.filter(booked).length;
    return { ...s, leads: own.length, visits, perLead: s.spend && own.length ? s.spend / own.length : null, perVisit: s.spend && visits ? s.spend / visits : null };
  }).filter((s) => s.leads);
  const paid = sources.filter((s) => s.perVisit !== null).sort((a, b) => a.perVisit! - b.perVisit!);
  const lost = leads.filter((l) => l.stage === "lost");
  return {
    total: leads.length,
    hot: leads.filter((l) => isOpen(l) && bandOf(l) === "Hot").length,
    engaged: leads.filter((l) => booked(l) || has(l, "replied") || has(l, "clicked")).length,
    booked: leads.filter(booked).length,
    won: leads.filter((l) => l.stage === "won").length,
    lost: lost.length,
    reasons: LOST_REASONS.map((r) => ({ reason: r, count: lost.filter((l) => l.lostReason === r).length })).filter((r) => r.count).sort((a, b) => b.count - a.count),
    sources,
    best: paid.length > 1 ? paid[0] : null,
    worst: paid.length > 1 ? paid[paid.length - 1] : null,
  };
}

/** Cells that start like a formula are quoted, so a spreadsheet will not run them. */
export function toCsv(leads: Lead[]) {
  const cell = (v: string | number) => { const s = String(v); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
  const rows = leads.map((l) => [l.name, l.phone, `${l.want}, ${l.bedrooms}-bedroom`, sourceLabel(l.source), l.stage, scoreOf(l), bandOf(l), l.createdAt, l.visit?.at ?? "", l.lostReason ?? ""]);
  return [["Name", "Phone", "Wants", "Source", "Stage", "Score", "Band", "Created", "Visit", "Lost reason"], ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

/** One short sentence: what should the team do with this lead now? */
export function advice(lead: Lead): string {
  if (lead.stage === "won") return `${lead.onboarding.filter(Boolean).length} of ${lead.onboarding.length} welcome steps done`;
  if (lead.stage === "lost") return `Said no: ${lead.lostReason?.toLowerCase()}`;
  if (lead.visit) return "Get ready for the visit";
  if (bandOf(lead) === "Hot") return "Call them now";
  if (has(lead, "bounced")) return "Check the phone and email";
  if (has(lead, "replied")) return "They wrote back. Answer them";
  return bandOf(lead) === "Cold" ? "No work for you. We message them every month" : "No work for you. We send them messages";
}

/** Sample people have no real number, and the demo buyer uses a made-up one. */
export const realPhone = (lead: Pick<Lead, "phone">) => (/^9\d{9}$/.test(lead.phone) && lead.phone !== "9800000000" ? lead.phone : null);
