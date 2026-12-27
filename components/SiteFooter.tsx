"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { OFFICIAL_SOURCES } from "@/components/landing/content";
import { APP_NAV } from "@/components/app/nav";
import { COPY as SHELL } from "@/components/app/shell.copy";
import { useLang } from "@/lib/useLang";
import { COPY } from "./SiteFooter.copy";

// The offline page is a focused screen: no website footer. The installed phone app hides it everywhere.
const NO_FOOTER = new Set(["/offline"]);

export function SiteFooter() {
  const pathname = usePathname();
  const [lang] = useLang();
  const t = COPY[lang];
  if (NO_FOOTER.has(pathname)) return null;
  return (
    <footer className="no-print app:hidden border-t border-border bg-background px-[max(1rem,env(safe-area-inset-left))] pt-10 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-[2fr_1fr_1fr]">
        <div className="flex flex-col gap-2">
          <p className="font-display text-xl tracking-wide uppercase">Survival Copilot</p>
          <p className="max-w-md text-sm text-muted-foreground">
            {t.disclaimer}
          </p>
          <Link href="/privacy" className="inline-flex min-h-11 items-center self-start text-sm underline-offset-4 hover:text-brand hover:underline">
            {t.privacy}
          </Link>
        </div>
        <div>
          <p className="mb-2 text-xs tracking-widest text-muted-foreground uppercase">{t.tools}</p>
          <ul className="flex flex-col">
            {APP_NAV.map((item) => (
              <li key={item.id}>
                <Link href={item.href} className="inline-flex min-h-11 items-center text-sm hover:text-brand">{SHELL[lang].nav[item.id]}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-2 text-xs tracking-widest text-muted-foreground uppercase">{t.sources}</p>
          <ul className="flex flex-col">
            {OFFICIAL_SOURCES.map((s) => (
              <li key={s.href}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm hover:text-brand">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
