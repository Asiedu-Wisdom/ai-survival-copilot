"use client";

import { useState } from "react";
import { CheckIcon, MinusIcon, PlayIcon, SparklesIcon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/useLang";
import type { Journey, SavedStatus } from "@/modules/journey/engine";
import { COPY } from "@/modules/journey/journey.copy";
import { useChangeStatus } from "@/components/journey/feedback";
import { dueLine } from "@/components/journey/parts";

/**
 * Home's quick check-in: one question at a time about steps not started yet ("Have you done
 * this yet?"), so the journey is kept up to date by answering. "Not yet" skips a step until the
 * next visit; nothing is saved for it. `skip` leaves out a step shown elsewhere (the next step).
 */
export function CheckIn({ journey, skip }: { journey: Journey; skip?: string }) {
  const [lang] = useLang();
  const t = COPY[lang];
  const change = useChangeStatus();
  const [later, setLater] = useState<string[]>([]);
  const [hidden, setHidden] = useState(false);
  const [answered, setAnswered] = useState(0);

  const questions = journey.tasks.filter((x) => x.status === "not_started" && x.id !== skip && !later.includes(x.id));
  const task = questions[0];
  if (hidden || (!task && answered === 0)) return null;

  const answer = (status: SavedStatus | "later") => {
    if (!task) return;
    setAnswered((n) => n + 1);
    if (status === "later") setLater((l) => [...l, task.id]);
    else change(task, status);
  };
  const btn = "flex h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-[background-color,transform] active:scale-[0.97]";

  return (
    <section aria-labelledby="check-in" className="no-print flex flex-col gap-3 rounded-3xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="check-in" className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex size-7 items-center justify-center rounded-full bg-amber-400/20 text-amber-700 dark:text-amber-300"><SparklesIcon aria-hidden className="size-4" /></span>
          {t.checkIn.title}
        </h2>
        <span className="flex items-center gap-1">
          {task && <span className="text-xs text-muted-foreground tabular-nums">{t.checkIn.left(questions.length)}</span>}
          <button type="button" aria-label={t.checkIn.hide} title={t.checkIn.hide} onClick={() => setHidden(true)} className="-mr-2 flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
            <XIcon aria-hidden className="size-4" />
          </button>
        </span>
      </div>

      {task ? (
        // A new key per question slides the next one in.
        <div key={task.id} className="slide-in flex flex-col gap-3" aria-live="polite">
          <div className="flex flex-col gap-1">
            <p className="text-[13px] text-muted-foreground">{t.checkIn.question}</p>
            <p className="text-lg leading-snug font-semibold">{task.title[lang]}</p>
            <p className="text-[13px] text-muted-foreground">{dueLine(task, lang)}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => answer("done")} className={cn(btn, "bg-brand text-brand-foreground hover:bg-brand/90")}>
              <CheckIcon aria-hidden className="size-4" strokeWidth={2.5} />{t.checkIn.yes}
            </button>
            <button type="button" onClick={() => answer("in_progress")} className={cn(btn, "bg-brand/10 text-brand hover:bg-brand/15")}>
              <PlayIcon aria-hidden className="size-3.5" />{t.checkIn.working}
            </button>
            <button type="button" onClick={() => answer("later")} className={cn(btn, "bg-muted hover:bg-muted/70")}>{t.checkIn.notYet}</button>
            <button type="button" onClick={() => answer("not_applicable")} className={cn(btn, "bg-muted text-muted-foreground hover:bg-muted/70")}>
              <MinusIcon aria-hidden className="size-4" />{t.checkIn.na}
            </button>
          </div>
        </div>
      ) : (
        <p className="slide-in flex items-center gap-2 text-[15px] font-medium" role="status">
          <span className="pop flex size-7 items-center justify-center rounded-full bg-brand text-brand-foreground"><CheckIcon aria-hidden className="size-4" strokeWidth={3} /></span>
          {t.checkIn.caughtUp}
        </p>
      )}
    </section>
  );
}
