"use client";
import { setTheme, useTheme } from "@/lib/theme";
import { Icon } from "./Icon";

export function ThemeSwitch() {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button type="button" className="switch" role="switch" aria-checked={theme === "dark"} aria-label="Dark mode" title={`Change to ${next}`} onClick={() => setTheme(next)}>
      <span><Icon name="sun" /></span><span><Icon name="moon" /></span>
    </button>
  );
}
