"use client";

import { useEffect, useState } from "react";

export type Lang = "en" | "fr";
const KEY = "sc-lang";

/** Interface language for the account pages: saved on the device, defaults to the browser's language. */
export function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "en" || saved === "fr") setLangState(saved);
      else if (navigator.language?.toLowerCase().startsWith("fr")) setLangState("fr");
    } catch {}
  }, []);
  const setLang = (l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch {}
  };
  return [lang, setLang];
}
