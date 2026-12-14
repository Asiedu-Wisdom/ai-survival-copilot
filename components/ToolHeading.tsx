"use client";

import type { LucideIcon } from "lucide-react";

/**
 * Page heading for the tool pages (Ask, Scam check, Resources), in the same style as the journey
 * screens (components/journey/parts.tsx ScreenHeader): a small icon tile, a plain title, one grey line.
 * `tool` and `eyebrow` are kept for callers; the title already says what the page is.
 */
export function ToolHeading({
  title,
  sub,
  icon: Icon,
  aside,
}: {
  tool?: string;
  eyebrow?: string;
  title: string;
  sub?: React.ReactNode;
  icon?: LucideIcon;
  aside?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-1.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <Icon className="size-5" />
            </span>
          )}
          <h1 className="text-[26px] leading-tight font-semibold tracking-tight sm:text-3xl">{title}</h1>
        </div>
        {aside}
      </div>
      {sub && <div className="text-sm leading-relaxed text-muted-foreground">{sub}</div>}
    </header>
  );
}
