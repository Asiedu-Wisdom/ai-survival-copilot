"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { LANG_KEY, detectLang, isLang, type Lang } from "./i18n";

export type { Lang } from "./i18n";

type Ctx = [Lang, (l: Lang) => void];
const LangContext = createContext<Ctx | null>(null);

/**
 * One language for the whole app. Saved on the device, defaults to the browser's language,
 * keeps <html lang> in step (screen readers, translation tools) and syncs across open tabs.
 */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setState] = useState<Lang>("en");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(LANG_KEY);
    } catch {}
    setState(detectLang(saved, navigator.language));
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_KEY && isLang(e.newValue)) setState(e.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {}
  }, []);

  const value = useMemo<Ctx>(() => [lang, setLang], [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

/** The app's language and a setter: `const [lang, setLang] = useLang()`. */
export function useLang(): Ctx {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used inside <LanguageProvider>");
  return ctx;
}

/** True once the student has picked a language themselves (not just the browser default). */
export function hasChosenLang(): boolean {
  try {
    return isLang(localStorage.getItem(LANG_KEY));
  } catch {
    return false;
  }
}
