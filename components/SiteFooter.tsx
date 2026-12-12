"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { OFFICIAL_SOURCES, TOOLS } from "@/components/landing/content";
import { WelcomeLink } from "@/components/Welcome";

// Sign-in, account and offline pages are focused screens: no website footer
// (they link to the privacy policy themselves). The installed app hides it everywhere.
const NO_FOOTER = new Set(["/login", "/account", "/offline"]);

export function SiteFooter() {
  const pathname = usePathname();
  if (NO_FOOTER.has(pathname)) return null;
  return (
    <footer className="no-print standalone:hidden border-t border-border bg-background px-[max(1rem,env(safe-area-inset-left))] pt-10 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-[2fr_1fr_1fr]">
        <div className="flex flex-col gap-2">
          <p className="font-display text-xl tracking-wide uppercase">Survival Copilot</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Practical guidance, not legal advice. Always check the official link before you act.
            <br />
            Conseils pratiques, pas un avis juridique : vérifiez toujours le lien officiel.
          </p>
          <Link href="/privacy" className="inline-flex min-h-11 items-center self-start text-sm underline-offset-4 hover:text-brand hover:underline">
            Privacy policy / Confidentialité
          </Link>
        </div>
        <div>
          <p className="mb-2 text-xs tracking-widest text-muted-foreground uppercase">Tools</p>
          <ul className="flex flex-col">
            {TOOLS.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="inline-flex min-h-11 items-center text-sm hover:text-brand">{t.label}</Link>
              </li>
            ))}
            <li>
              <WelcomeLink className="inline-flex min-h-11 items-center text-sm hover:text-brand" />
            </li>
          </ul>
        </div>
        <div>
          <p className="mb-2 text-xs tracking-widest text-muted-foreground uppercase">Official sources</p>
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
