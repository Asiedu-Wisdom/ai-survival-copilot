"use client";

import { useLang } from "@/lib/useLang";
import { LANGS } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Compact EN | FR switch for the header and menu. Changes the language of the whole app. */
export function LanguageToggle({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  const [lang, setLang] = useLang();
  return (
    <div role="group" aria-label="Language / Langue" className={cn("flex rounded-full p-0.5 ring-1", onDark ? "ring-white/40" : "ring-border", className)}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={cn(
            "inline-flex h-10 min-w-11 items-center justify-center rounded-full px-2 text-xs font-semibold uppercase transition-colors",
            lang === l
              ? onDark ? "bg-white text-black" : "bg-foreground text-background"
              : onDark ? "text-white/80 hover:text-white" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
