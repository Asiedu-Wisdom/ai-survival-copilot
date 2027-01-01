"use client";

import Link from "next/link";
import { MessageCircleQuestionIcon, PlaneIcon } from "lucide-react";
import { useLang } from "@/lib/useLang";
import { COPY } from "@/app/(tools)/start/start.copy";

/** For students not in France yet whose country has no before-departure steps yet (Ghana has them: predeparture.ts). */
export function BeforeLeaving() {
  const [lang] = useLang();
  const t = COPY[lang].beforeLeaving;
  return (
    <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 font-semibold"><PlaneIcon aria-hidden className="size-4 text-brand" />{t.title}</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">{t.body}</p>
      <Link href={`/ask?q=${encodeURIComponent(t.askQ)}`} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-brand">
        <MessageCircleQuestionIcon aria-hidden className="size-4" />{t.ask}
      </Link>
    </section>
  );
}
