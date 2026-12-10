"use client";

import { useEffect } from "react";
import { THEME_COLORS, THEME_STORAGE_KEY, ThemePreference } from "@/lib/theme";
import { useLocalStorage } from "./useLocalStorage";

export type { ThemePreference };

function apply(preference: ThemePreference) {
  const dark =
    preference === "dark" ||
    (preference === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  // The theme-color tags follow the OS scheme (their media queries); a fixed
  // choice must repaint the browser toolbar to match the page.
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const scheme = preference === "system" ? (meta.media.includes("dark") ? "dark" : "light") : dark ? "dark" : "light";
    meta.content = THEME_COLORS[scheme];
  }
}

export function useTheme() {
  const [preference, setPreference, hydrated] =
    useLocalStorage<ThemePreference>(THEME_STORAGE_KEY, "system");

  useEffect(() => {
    // Before hydration the inline bootstrap script (lib/theme.ts) has already set the class.
    if (!hydrated) return;
    apply(preference);

    if (preference !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference, hydrated]);

  return { preference, setPreference };
}
