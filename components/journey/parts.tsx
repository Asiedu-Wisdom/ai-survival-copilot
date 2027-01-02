"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon, ChevronRightIcon, CloudAlertIcon, CloudCheckIcon, CloudIcon, HourglassIcon, LoaderCircleIcon, MinusIcon, SmartphoneIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getSupabase } from "@/lib/supabase/client";
import { useLang } from "@/lib/useLang";
import { SAVED_STATUSES, type Journey, type JourneyTask, type TaskStatus } from "@/modules/journey/engine";
import { whyShown } from "@/modules/journey/reasons";
import { lateness, notOpenYet } from "@/modules/journey/lateness";
import { COPY } from "@/modules/journey/journey.copy";
import { useJourney } from "@/modules/journey/useJourney";
import { TypeText } from "@/components/TypeText";
import { useChangeStatus, useFeedback } from "@/components/journey/feedback";

export const todayIso = () => new Date().toISOString().slice(0, 10);

export function niceDate(d: string, lang: "en" | "fr") {
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
}
/** "27 Nov", with the year only when it isn't this year. */
export function shortDate(d: string, lang: "en" | "fr") {
  const sameYear = d.slice(0, 4) === todayIso().slice(0, 4);
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
}

export function domain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** "April" / "avril": the month a step opens in. */
export function monthName(d: string, lang: "en" | "fr") {
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { month: "long", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
}

/**
 * "By 27 Nov", plus " · Deadline 20 Feb 2027" when there is a legal deadline.
 * "Opens in April" for a step not open yet, and "When you can" for a recommended date long past
 * (no legal deadline: see lateness.ts).
 */
export function dueLine(task: JourneyTask, lang: "en" | "fr", today = todayIso()) {
  const t = COPY[lang];
  if (notOpenYet(task)) return t.opensIn(monthName(task.opensOn!, lang));
  if (lateness(task, today) === "anytime") return t.whenYouCan;
  const due = `${t.dueShort} ${shortDate(task.due, lang)}`;
  return task.hardDeadline ? `${due} · ${t.deadlineShort} ${shortDate(task.hardDeadline, lang)}` : due;
}

/** Small round status marker used in lists. */
export function StatusDot({ status, className }: { status: TaskStatus; className?: string }) {
  const base = "flex size-6 shrink-0 items-center justify-center rounded-full";
  if (status === "done") return <span aria-hidden className={cn(base, "bg-brand text-brand-foreground", className)}><CheckIcon className="size-3.5" strokeWidth={3} /></span>;
  if (status === "in_progress") return <span aria-hidden className={cn(base, "border-2 border-brand", className)}><span className="size-2.5 rounded-full bg-brand" /></span>;
  if (status === "blocked") return <span aria-hidden className={cn(base, "bg-muted text-muted-foreground", className)}><HourglassIcon className="size-3.5" /></span>;
  if (status === "not_applicable") return <span aria-hidden className={cn(base, "border-2 border-dashed border-border text-muted-foreground", className)}><MinusIcon className="size-3.5" /></span>;
  return <span aria-hidden className={cn(base, "border-2 border-border", className)} />;
}

/** Status as a small pill, for the task page header. */
export function StatusPill({ status }: { status: TaskStatus }) {
  const [lang] = useLang();
  const t = COPY[lang];
  const tone = status === "done" ? "bg-brand/10 text-brand" : status === "in_progress" ? "bg-brand/10 text-brand" : "bg-muted text-muted-foreground";
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold", tone)}>
      <StatusDot status={status} className="size-4 [&_svg]:size-2.5" />
      {t.status[status]}
    </span>
  );
}

/** Only for "deadline" and "late": a step that is "anytime" gets no pill. */
export function LatePill({ kind }: { kind: "deadline" | "late" }) {
  const [lang] = useLang();
  const t = COPY[lang];
  return (
    <span className={cn("inline-flex h-7 items-center rounded-full px-2.5 text-xs font-semibold", kind === "deadline" ? "bg-destructive/10 text-destructive" : "bg-amber-500/15 text-amber-800 dark:text-amber-300")}>
      {kind === "deadline" ? t.deadlinePassed : t.overdue}
    </span>
  );
}

/** The date line under a task title: deadline first when there is one, lateness coloured. */
export function TaskMeta({ task }: { task: JourneyTask }) {
  const [lang] = useLang();
  const t = COPY[lang];
  const today = todayIso();
  const late = lateness(task, today);
  if (task.savedStatus === "done") return <span className="text-muted-foreground">{t.status.done}</span>;
  if (task.savedStatus === "not_applicable") return <span className="text-muted-foreground">{t.status.not_applicable}</span>;
  // Not open yet: "Opens in April" says it all.
  const prefix = notOpenYet(task) ? "" : task.status === "blocked" ? `${t.status.blocked} · ` : task.status === "in_progress" ? `${t.status.in_progress} · ` : "";
  return (
    <span className={cn(late === "deadline" ? "text-destructive" : late === "late" ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>
      {prefix}
      {dueLine(task, lang, today)}
      {(late === "deadline" || late === "late") && ` · ${late === "deadline" ? t.deadlinePassed : t.overdue}`}
    </span>
  );
}

/** A group of rows in one rounded card, separated by hairlines (settings-list style). */
export function List({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card", className)}>{children}</ul>;
}

/**
 * The round marker at the start of a row, as a button: tap to tick the step done (or untick it).
 * A waiting step can't be ticked: tapping says which step to finish first.
 */
export function TickButton({ task }: { task: JourneyTask }) {
  const [lang] = useLang();
  const t = COPY[lang];
  const { journey } = useJourney();
  const change = useChangeStatus();
  const { toast } = useFeedback();
  const [popped, setPopped] = useState(false);
  const done = task.savedStatus === "done";
  const tap = "no-print -my-2 -ml-2 flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-muted active:bg-muted";

  if (task.status === "blocked") {
    const first = task.blockedBy.map((id) => journey?.tasks.find((x) => x.id === id)?.title[lang]).filter(Boolean).join(", ");
    const why = notOpenYet(task) ? t.statusHelp.notOpen(monthName(task.opensOn!, lang)) : t.feedback.waitingOn(first);
    return (
      <button type="button" className={tap} aria-label={`${task.title[lang]}: ${t.status.blocked}`} onClick={() => toast({ message: why })}>
        <StatusDot status="blocked" />
      </button>
    );
  }
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={done ? t.feedback.markUndone(task.title[lang]) : t.feedback.markDone(task.title[lang])}
      className={tap}
      onClick={() => { setPopped(true); change(task, done ? "not_started" : "done"); }}
    >
      <StatusDot key={task.status} status={task.status} className={cn(popped && "pop")} />
    </button>
  );
}

/** What a row shows when opened in place: the essentials, status buttons and a link to the full step. */
function TaskPanel({ task }: { task: JourneyTask }) {
  const [lang] = useLang();
  const t = COPY[lang];
  const { data } = useJourney();
  const change = useChangeStatus();
  const why = data.profile ? whyShown(task.id, data.profile, data.about) : null;
  const ready = task.documents.filter((d) => data.docs[d.id] === "ready").length;
  return (
    <div className="flex flex-col gap-3 pr-4 pb-4 pl-[3.25rem]">
      <p className="text-sm leading-relaxed">{task.detail[lang]}</p>
      {task.confirm && <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-[13px] leading-snug"><span className="font-semibold">{t.task.toConfirm}</span> {task.confirm[lang]}</p>}
      {why && <p className="text-[13px] leading-snug text-muted-foreground"><span className="font-medium text-foreground">{t.task.whyShown}</span> · {why[lang]}</p>}
      {task.documents.length > 0 && (
        <Link href="/documents" className="self-start text-[13px] font-medium text-brand hover:underline">{t.feedback.docsReady(ready, task.documents.length)}</Link>
      )}
      <div role="radiogroup" aria-label={t.task.statusTitle} className="no-print grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 sm:grid-cols-4">
        {SAVED_STATUSES.map((st) => {
          const on = task.savedStatus === st;
          return (
            <button
              key={st}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => change(task, st)}
              className={cn("h-10 rounded-lg px-2 text-[13px] font-medium transition-colors", on ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
            >
              {t.status[st]}
            </button>
          );
        })}
      </div>
      <Link href={`/journey/task/${task.id}`} className="group inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-brand">
        {t.feedback.openFull}<ArrowRightIcon aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}

/** One task as a list row: tick it from the list, or tap it to open the details in place. */
export function TaskRow({ task }: { task: JourneyTask }) {
  const [lang] = useLang();
  const [open, setOpen] = useState(false);
  const finished = task.savedStatus === "done" || task.savedStatus === "not_applicable";
  const panelId = `panel-${task.id}`;
  return (
    <li className={cn("transition-colors", open && "bg-muted/30")}>
      <div className="flex min-h-16 items-center gap-1.5 pl-4">
        <TickButton task={task} />
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pr-4 text-left"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className={cn("text-[15px] leading-snug font-medium transition-colors", finished && "text-muted-foreground")}>{task.title[lang]}</span>
            <span className="text-[13px]"><TaskMeta task={task} /></span>
          </span>
          <ChevronRightIcon aria-hidden className={cn("size-4 shrink-0 text-muted-foreground/60 transition-transform duration-300", open && "rotate-90")} />
        </button>
      </div>
      <div id={panelId} className={cn("grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden" inert={!open}>
          <TaskPanel task={task} />
        </div>
      </div>
    </li>
  );
}

/** Counts from the last value to `target` (from 0 the first time). Instant with reduced motion. */
function useCountUp(target: number, ms = 900) {
  const [value, setValue] = useState(0);
  const latest = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      latest.current = target;
      setValue(target);
      return;
    }
    const from = latest.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      latest.current = from + (target - from) * (1 - Math.pow(1 - k, 3));
      setValue(latest.current);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

export function ProgressBar({ percent, label, className }: { percent: number | null; label: string; className?: string }) {
  // Start empty, then fill, so the bar grows when the screen opens.
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(percent ?? 0));
    return () => cancelAnimationFrame(id);
  }, [percent]);
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent ?? 0} className={cn("h-1.5 overflow-hidden rounded-full bg-muted", className)}>
      <div className="h-full rounded-full bg-brand transition-[width] duration-700 ease-out motion-reduce:transition-none" style={{ width: `${shown}%` }} />
    </div>
  );
}

export function ProgressRing({ percent, size = 72 }: { percent: number | null; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const p = useCountUp(percent ?? 0);
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={7} className="stroke-muted" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={7} strokeLinecap="round" className="stroke-brand" strokeDasharray={c} strokeDashoffset={c - (c * p) / 100} />
      </svg>
      <span className="absolute text-base font-semibold tabular-nums">{Math.round(p)}%</span>
    </span>
  );
}

/** Where the journey is saved: one small, quiet line. */
export function SaveStatus({ className }: { className?: string }) {
  const [lang] = useLang();
  const t = COPY[lang].cloud;
  const { cloud } = useJourney();
  const Icon = cloud === "error" ? CloudAlertIcon : cloud === "loading" || cloud === "saving" ? LoaderCircleIcon : cloud === "saved" ? CloudCheckIcon : SmartphoneIcon;
  return (
    <span role="status" className={cn("no-print inline-flex items-center gap-1.5 text-xs", cloud === "error" ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground", className)}>
      <Icon aria-hidden className={cn("size-3.5", (cloud === "loading" || cloud === "saving") && "animate-spin motion-reduce:animate-none")} />
      {t[cloud]}
    </span>
  );
}

/** Compact screen header for the app screens (the landing page keeps the big display type). */
export function ScreenHeader({ title, sub, back, actions, typed }: { title: string; sub?: React.ReactNode; back?: { href: string; label: string }; actions?: React.ReactNode; typed?: boolean }) {
  return (
    <header className="flex flex-col gap-1">
      {back && (
        <Link href={back.href} className="no-print -ml-1 inline-flex min-h-11 items-center gap-1 self-start text-sm font-medium text-brand">
          <ChevronRightIcon aria-hidden className="size-4 rotate-180" />{back.label}
        </Link>
      )}
      <div className="flex items-start justify-between gap-3">
        <h1 key={typed ? title : undefined} className="text-[26px] leading-tight font-semibold tracking-tight sm:text-3xl">{typed ? <TypeText text={title} step={60} caret /> : title}</h1>
        {actions}
      </div>
      {sub && <div className="text-sm text-muted-foreground">{sub}</div>}
    </header>
  );
}

/** For guests, when accounts are on: a quiet card offering to save the journey to an account. */
export function SignInCard({ next }: { next: string }) {
  const [lang] = useLang();
  const t = COPY[lang].cloud;
  const { user } = useJourney();
  if (user || !getSupabase()) return null;
  return (
    <div className="no-print flex items-center gap-3 rounded-2xl bg-muted/60 px-4 py-3">
      <CloudIcon aria-hidden className="size-5 shrink-0 text-brand" />
      <p className="flex-1 text-sm leading-snug">{t.signIn}</p>
      <Link href={`/login?next=${encodeURIComponent(next)}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-9 shrink-0 bg-background font-semibold")}>{t.signInCta}</Link>
    </div>
  );
}

/**
 * Shows the page only once the journey is known. Before the device copy is read: an empty
 * placeholder (no flash). Without setup answers: a card that leads to the setup questions.
 */
export function JourneyGate({ children }: { children: (j: Journey) => React.ReactNode }) {
  const [lang] = useLang();
  const t = COPY[lang];
  const { loaded, journey } = useJourney();
  if (!loaded) return <div aria-busy="true" aria-label={t.loading} className="min-h-[60vh]" />;
  if (!journey)
    return (
      <div className="flex flex-col items-start gap-3 rounded-3xl bg-muted/60 p-6">
        <h1 className="text-2xl font-semibold tracking-tight">{t.setup.title}</h1>
        <p className="text-muted-foreground">{t.setup.body}</p>
        <Link href="/start" className={cn(buttonVariants({ size: "lg" }), "mt-1 h-11 px-5 font-semibold")}>{t.setup.cta}</Link>
      </div>
    );
  return <>{children(journey)}</>;
}
