"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_THEME, THEME_KEY, isThemeChoice, type ThemeChoice } from "./theme";

declare global {
  interface Window {
    __scApplyTheme?: () => void;
  }
}

/** Event fired on this page when the choice changes (other tabs get the storage event). */
const CHANGE = "themechange";

function apply() {
  window.__scApplyTheme?.();
}

/** Keeps the look in step with the device setting and with other tabs. Mounted once, in the root layout. */
export function ThemeSync() {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onStorage = (e: StorageEvent) => e.key === THEME_KEY && apply();
    media.addEventListener("change", apply);
    window.addEventListener("storage", onStorage);
    apply(); // also sets the theme-color tags Next.js added after the <head> script ran
    return () => {
      media.removeEventListener("change", apply);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return null;
}

/** The saved appearance choice and a setter that applies it at once. */
export function useTheme(): [ThemeChoice, (c: ThemeChoice) => void] {
  const [choice, setChoice] = useState<ThemeChoice>(DEFAULT_THEME);
  useEffect(() => {
    const read = () => {
      try {
        const s = localStorage.getItem(THEME_KEY);
        setChoice(isThemeChoice(s) ? s : DEFAULT_THEME);
      } catch {}
    };
    read();
    window.addEventListener(CHANGE, read);
    return () => window.removeEventListener(CHANGE, read);
  }, []);
  const set = useCallback((c: ThemeChoice) => {
    try {
      // Light is the default, so it needs no key; "system" and "dark" are saved.
      if (c === DEFAULT_THEME) localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, c);
    } catch {}
    setChoice(c);
    apply();
    window.dispatchEvent(new Event(CHANGE));
  }, []);
  return [choice, set];
}
