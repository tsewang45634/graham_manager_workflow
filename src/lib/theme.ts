"use client";
import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./theme-script";

export type Theme = "light" | "dark";
const DARK = "(prefers-color-scheme: dark)";
const CHANGED = "grahak-theme-changed";

/** The owner's own choice wins. Without one, the app follows the computer or phone. */
function read(): Theme {
  const chosen = document.documentElement.dataset.theme;
  return chosen === "light" || chosen === "dark" ? chosen : matchMedia(DARK).matches ? "dark" : "light";
}

function subscribe(fn: () => void) {
  const media = matchMedia(DARK);
  const otherTab = (e: StorageEvent) => {
    if (e.key !== THEME_KEY || (e.newValue !== "light" && e.newValue !== "dark")) return;
    document.documentElement.dataset.theme = e.newValue;
    fn();
  };
  media.addEventListener("change", fn);
  window.addEventListener(CHANGED, fn);
  window.addEventListener("storage", otherTab);
  return () => {
    media.removeEventListener("change", fn);
    window.removeEventListener(CHANGED, fn);
    window.removeEventListener("storage", otherTab);
  };
}

export const useTheme = () => useSyncExternalStore<Theme>(subscribe, read, () => "light");

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage is blocked, so it lasts until the page closes */ }
  window.dispatchEvent(new Event(CHANGED));
}
