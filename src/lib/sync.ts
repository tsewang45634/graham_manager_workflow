import type { Lead, Workspace } from "./types";

/** What the browser and the server send each other. */
export type Settings = Omit<Workspace, "id" | "slug" | "leads">;
export type PublicBusiness = Pick<Workspace, "slug" | "business" | "features" | "lang" | "offer" | "edits" | "instant">;

export interface Saved { workspace: Workspace; version: number; leadVersions: Record<string, number> }
export interface ServerState { user: { id: string; name: string; email: string }; businesses: Saved[] }

/** Only what changed. A version is the one this browser last saw, so newer work is never overwritten. */
export interface Change {
  businessId: string;
  settings?: { value: Settings; version: number };
  leads: { value: Lead; version: number | null }[];
  removed: string[];
}
export interface ChangeResult {
  version: number;
  leadVersions: Record<string, number>;
  /** Someone else saved these first, so this is what the server kept. A missing lead was deleted. */
  newer: { settings?: { value: Settings; version: number }; leads: { id: string; value: Lead | null; version: number }[] };
}

export function settingsOf(ws: Workspace): Settings {
  const { business, features, lang, offer, done, approved, edits, instant, followUps, widgets } = ws;
  return { business, features, lang, offer, done, approved, edits, instant, followUps, widgets };
}

/** Compares two copies of one business. Null when nothing changed. */
export function diff(old: Saved, now: Workspace): Change | null {
  const settings = settingsOf(now);
  const before = new Map(old.workspace.leads.map((l) => [l.id, JSON.stringify(l)]));
  const change: Change = {
    businessId: now.id,
    leads: now.leads.filter((l) => before.get(l.id) !== JSON.stringify(l)).map((value) => ({ value, version: old.leadVersions[value.id] ?? null })),
    removed: old.workspace.leads.filter((l) => !now.leads.some((x) => x.id === l.id)).map((l) => l.id),
  };
  if (JSON.stringify(settings) !== JSON.stringify(settingsOf(old.workspace))) change.settings = { value: settings, version: old.version };
  return change.settings || change.leads.length || change.removed.length ? change : null;
}
