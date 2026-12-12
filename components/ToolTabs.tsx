"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CitySelect } from "@/components/CitySelect";
import { TOOLS } from "@/components/landing/content";
import { cn } from "@/lib/utils";

export function ToolTabs() {
  const pathname = usePathname();
  return (
    <div className="no-print border-b border-border">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-3 px-[max(1rem,env(safe-area-inset-left))]">
        <nav aria-label="Tools" className="-mb-px flex standalone:hidden max-w-full overflow-x-auto">
          {TOOLS.map((t) => {
            const active = pathname === t.href;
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
                {t.label}
              </Link>
            );
          })}
        </nav>
        <div className="order-first w-full py-2 sm:order-none sm:w-auto sm:py-0">
          <CitySelect />
        </div>
      </div>
    </div>
  );
}
