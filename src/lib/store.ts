"use client";
import { useSyncExternalStore } from "react";
import { seedState } from "./seed";
import type { AppState, Workspace } from "./types";

/**
 * All data lives in this browser. Every screen goes through useApp and update,
 * so a real database can replace this file without touching the screens.
 */
const KEY = "grahak-manager";
const listeners = new Set<() => void>();
let state: AppState | null = null;

function parse(raw: string | null): AppState | null {
  try {
    const data = raw ? JSON.parse(raw) : null;
    return data?.version === 1 && Array.isArray(data.workspaces) && data.workspaces.length ? data : null;
  } catch {
    return null;
  }
}

function read(): AppState {
  if (!state) {
    try { state = parse(localStorage.getItem(KEY)); } catch { /* storage is blocked */ }
    if (!state) write(seedState());
  }
  return state!;
}

function write(next: AppState) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* works in memory only */ }
}

function onStorage(e: StorageEvent) {
  if (e.key !== KEY) return;
  state = parse(e.newValue) ?? seedState();
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  if (!listeners.size) window.addEventListener("storage", onStorage);
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) window.removeEventListener("storage", onStorage);
  };
}

/** Null on the server and during the first paint, then the saved data. */
export const useApp = () => useSyncExternalStore(subscribe, read, () => null);

export function update(change: (draft: AppState) => void) {
  const draft = structuredClone(read());
  change(draft);
  write(draft);
  listeners.forEach((fn) => fn());
}

export const reset = () => update((d) => { Object.assign(d, seedState()); });

export const currentOf = (s: AppState): Workspace => s.workspaces.find((w) => w.id === s.currentId) ?? s.workspaces[0];

export const updateWorkspace = (id: string, change: (ws: Workspace) => void) =>
  update((d) => { const ws = d.workspaces.find((w) => w.id === id); if (ws) change(ws); });
