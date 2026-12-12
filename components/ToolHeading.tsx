"use client";

import type { LucideIcon } from "lucide-react";
import { useLang } from "@/lib/useLang";

/** Landing-style page heading for the tool pages: brand eyebrow + display-font h1. */
export function ToolHeading({
  tool,
  title,
  sub,
  icon: Icon,
  aside,
  eyebrow,
}: {
  tool: string;
  /** Replaces the "Tool · <tool>" label (for screens that aren't tools, such as Home). */
  eyebrow?: string;
  title: string;
  sub?: React.ReactNode;
  icon?: LucideIcon;
  aside?: React.ReactNode;
}) {
  const [lang] = useLang();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-widest text-brand uppercase">
            {Icon && <Icon aria-hidden className="size-4" />}
            {eyebrow ?? `${lang === "fr" ? "Outil" : "Tool"} · ${tool}`}
          </p>
          <h1 className="font-display text-4xl leading-[0.95] tracking-tight uppercase sm:text-5xl">{title}</h1>
        </div>
        {aside}
      </div>
      {sub && <div className="text-sm text-muted-foreground">{sub}</div>}
    </div>
  );
}
