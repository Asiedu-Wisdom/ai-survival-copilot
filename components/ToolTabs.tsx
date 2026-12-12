"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CitySelect } from "@/components/CitySelect";
import { TOOLS } from "@/components/landing/content";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";

export function ToolTabs() {
  const pathname = usePathname();
  const [lang] = useLang();
  const nav = useRef<HTMLElement>(null);
  // On narrow phones the tabs scroll sideways: keep the current one visible.
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && nav.current) nav.current.scrollLeft = el.offsetLeft - (nav.current.clientWidth - el.offsetWidth) / 2;
  }, [pathname]);
  // The city changes answers on these tools. On the journey screens it's one of the setup answers instead.
  const showCity = ["/ask", "/scam", "/resources"].includes(pathname);
  return (
    <div className={cn("no-print border-b border-border", !showCity && "standalone:hidden")}>
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-3 px-[max(1rem,env(safe-area-inset-left))]">
        <nav ref={nav} aria-label="Tools" className="-mb-px flex max-w-full overflow-x-auto standalone:hidden">
          {TOOLS.map((t) => {
            const active = pathname === t.href || !!t.match?.some((m) => pathname.startsWith(m));
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors",
                  active ? "border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label[lang]}
              </Link>
            );
          })}
        </nav>
        {showCity && (
          <div className="order-first w-full py-2 sm:order-none sm:w-auto sm:py-0">
            <CitySelect />
          </div>
        )}
      </div>
    </div>
  );
}
