"use client";

import Link from "next/link";
import { ArrowRightIcon, MessageCircleQuestionIcon, PlaneIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { COPY } from "@/app/(tools)/start/start.copy";

/**
 * For students coming soon who aren't EU citizens and haven't said where they live (needsCountry in
 * abroad.ts): the before-departure steps depend on the country, so this asks for it.
 */
export function BeforeLeaving() {
  const [lang] = useLang();
  const t = COPY[lang].beforeLeaving;
  return (
    <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 font-semibold"><PlaneIcon aria-hidden className="size-4 text-brand" />{t.title}</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">{t.body}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
        <Link href="/start?edit=residence" className={cn(buttonVariants(), "h-11 rounded-xl px-4")}>
          {t.cta}<ArrowRightIcon data-icon="inline-end" />
        </Link>
        <Link href={`/ask?q=${encodeURIComponent(t.askQ)}`} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand">
          <MessageCircleQuestionIcon aria-hidden className="size-4" />{t.ask}
        </Link>
      </div>
    </section>
  );
}
