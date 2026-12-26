"use client";
import { useSyncExternalStore } from "react";
import { diff, type Change, type ChangeResult, type Saved, type ServerState } from "./sync";
import type { AppState, Workspace } from "./types";

/**
 * The screens read from memory, so every press feels instant. Changes go to the database a moment later,
 * and new people from the web form arrive every few seconds.
 */
const SAVE_AFTER = 500;
const LOOK_EVERY = 15_000;

export type Trouble = "offline" | "database" | "refused" | "newer" | null;
export const NO_DATABASE = "The database is not connected yet. In Vercel, add a database to this project, then deploy again.";
const listeners = new Set<() => void>();
let state: AppState | null = null;
let trouble: Trouble = null;
/** What the database has, as far as this browser knows. */
let base = new Map<string, Saved>();
let saving = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let loading: Promise<void> | null = null;
/** Goes up with every change, so an answer that is out of date can be thrown away. */
let edits = 0;

const tell = () => listeners.forEach((fn) => fn());
function setTrouble(next: Trouble) { if (trouble !== next) { trouble = next; tell(); } }
// The whole page loads again, so nothing from this login stays in memory.
// eslint-disable-next-line @next/next/no-location-assign-relative-destination
const toLogin = () => window.location.assign("/login");

/* The chosen business and the closed help boxes are only for this browser. */
const prefsKey = (user: string) => `grahak-view-${user}`;
function readPrefs(user: string): { currentId?: string; help?: Record<string, boolean> } {
  try { return JSON.parse(localStorage.getItem(prefsKey(user)) ?? "{}") ?? {}; } catch { return {}; }
}
function writePrefs() {
  if (!state) return;
  try { localStorage.setItem(prefsKey(state.user.id), JSON.stringify({ currentId: state.currentId, help: state.help })); } catch { /* storage is blocked */ }
}

const pending = (): Change[] => (state?.workspaces ?? []).flatMap((ws) => { const old = base.get(ws.id); return (old && diff(old, ws)) || []; });

async function load() {
  const at = edits;
  const answer = await fetch("/api/state", { cache: "no-store" });
  if (answer.status === 401) return toLogin();
  if (answer.status === 503) return setTrouble("database");
  if (!answer.ok) throw new Error("The server did not answer");
  const fresh: ServerState = await answer.json();
  // Something was changed or saved in the meantime. The next look gets it.
  if (state && (at !== edits || saving || pending().length)) return;
  const prefs = state ?? readPrefs(fresh.user.id);
  base = new Map(fresh.businesses.map((b) => [b.workspace.id, b]));
  const workspaces = fresh.businesses.map((b) => b.workspace);
  const currentId = workspaces.some((w) => w.id === prefs.currentId) ? prefs.currentId! : workspaces[0]?.id ?? "";
  state = { user: fresh.user, workspaces, currentId, help: prefs.help ?? {} };
  if (trouble === "database") trouble = null;
  tell();
}

/** Gets the newest data. Runs once at a time. */
export function refresh(): Promise<void> {
  loading ??= load().then(() => { if (trouble === "offline" && !pending().length) setTrouble(null); }, () => setTrouble("offline")).finally(() => { loading = null; });
  return loading;
}

/** Puts the server's newer copy in place of ours. */
function accept(change: Change, sent: Workspace, result: ChangeResult) {
  const old = base.get(change.businessId)!;
  const gone = new Set(change.removed);
  const leads = new Map(old.workspace.leads.filter((l) => !gone.has(l.id)).map((l) => [l.id, l]));
  for (const { value } of change.leads) if (result.leadVersions[value.id]) leads.set(value.id, value);
  const leadVersions = { ...old.leadVersions, ...result.leadVersions };
  for (const l of result.newer.leads) {
    if (l.value) { leads.set(l.id, l.value); leadVersions[l.id] = l.version; } else { leads.delete(l.id); delete leadVersions[l.id]; }
  }
  for (const id of gone) delete leadVersions[id];
  const settings = result.newer.settings?.value ?? change.settings?.value ?? {};
  base.set(change.businessId, { workspace: { ...old.workspace, ...settings, leads: [...leads.values()] }, version: result.version, leadVersions });

  if (!state || (!result.newer.settings && !result.newer.leads.length)) return;
  const newer = new Map(result.newer.leads.map((l) => [l.id, l.value]));
  state = { ...state, workspaces: state.workspaces.map((ws) => {
    if (ws.id !== sent.id) return ws;
    const mine = ws.leads.flatMap((l) => { if (!newer.has(l.id)) return [l]; const v = newer.get(l.id); newer.delete(l.id); return v ? [v] : []; });
    return { ...ws, ...result.newer.settings?.value, leads: [...mine, ...[...newer.values()].filter((l) => l !== null)] };
  }) };
  setTrouble("newer");
  tell();
}

async function save() {
  clearTimeout(timer);
  timer = undefined;
  if (saving || !state) return;
  const changes = pending();
  if (!changes.length) return;
  saving = true;
  let again = SAVE_AFTER;
  try {
    for (const change of changes) {
      const sent = state.workspaces.find((w) => w.id === change.businessId)!;
      const body = JSON.stringify(change);
      // A small save still finishes when the person closes the page.
      const answer = await fetch("/api/save", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: body.length < 60_000 });
      if (answer.status === 401) return toLogin();
      if (answer.status >= 400 && answer.status < 500) {
        // Sending the same thing again cannot work, so go back to what is saved.
        console.error("Not saved:", await answer.text());
        const kept = base.get(change.businessId)!.workspace;
        state = { ...state, workspaces: state.workspaces.map((w) => (w.id === kept.id ? kept : w)) };
        setTrouble("refused");
        tell();
        continue;
      }
      if (!answer.ok) throw new Error("The server did not answer");
      accept(change, sent, await answer.json());
      if (trouble === "offline") setTrouble(null);
    }
  } catch {
    setTrouble("offline");
    again = 4000;
  } finally {
    saving = false;
    edits++;
    if (pending().length) timer ??= setTimeout(save, again);
  }
}

const onHide = () => { if (document.visibilityState === "hidden") void save(); else void refresh(); };
const onLeave = (e: BeforeUnloadEvent) => { if (!pending().length) return; void save(); if (trouble === "offline") e.preventDefault(); };
let look: ReturnType<typeof setInterval> | undefined;

function subscribe(fn: () => void) {
  if (!listeners.size) {
    void refresh();
    look = setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, LOOK_EVERY);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onLeave);
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (listeners.size) return;
    clearInterval(look);
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("beforeunload", onLeave);
  };
}

/** Null on the server and until the first answer, then the data. */
export const useApp = () => useSyncExternalStore(subscribe, () => state, () => null);
export const useTrouble = () => useSyncExternalStore(subscribe, () => trouble, () => null);
export const clearTrouble = () => setTrouble(null);

export function updateWorkspace(id: string, change: (ws: Workspace) => void) {
  if (!state) return;
  const draft = structuredClone(state.workspaces.find((w) => w.id === id));
  if (!draft) return;
  change(draft);
  state = { ...state, workspaces: state.workspaces.map((w) => (w.id === id ? draft : w)) };
  edits++;
  clearTimeout(timer);
  timer = setTimeout(save, SAVE_AFTER);
  tell();
}

function setView(part: Partial<Pick<AppState, "currentId" | "help">>) {
  if (!state) return;
  state = { ...state, ...part };
  writePrefs();
  tell();
}
export const openBusiness = (currentId: string) => setView({ currentId });
export const setHelp = (path: string, on: boolean) => { if (state) setView({ help: { ...state.help, [path]: on } }); };

/** Returns a problem to show, or null when the business is ready and open. */
export async function addBusiness(name: string, sample: boolean): Promise<string | null> {
  try {
    const answer = await fetch("/api/businesses", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, sample }) });
    if (answer.status === 401) { toLogin(); return null; }
    const made = await answer.json();
    if (!answer.ok) return made.error;
    const saved = made as Saved;
    base.set(saved.workspace.id, saved);
    if (state) state = { ...state, workspaces: [...state.workspaces, saved.workspace] };
    edits++;
    openBusiness(saved.workspace.id);
    return null;
  } catch {
    return "No connection. Please try again.";
  }
}

/** Saves what is left, then ends the login on this computer. */
export async function logOut() {
  while (saving) await new Promise((done) => setTimeout(done, 50));
  await save();
  if (pending().length) return;
  const answer = await fetch("/api/auth/sign-out", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }).catch(() => null);
  if (answer?.ok) toLogin(); else setTrouble("offline");
}

export const currentOf = (s: AppState): Workspace | undefined => s.workspaces.find((w) => w.id === s.currentId) ?? s.workspaces[0];
