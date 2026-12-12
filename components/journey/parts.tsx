"use client";

import Link from "next/link";
import { CheckIcon, ChevronRightIcon, CloudAlertIcon, CloudCheckIcon, CloudIcon, HourglassIcon, LoaderCircleIcon, MinusIcon, SmartphoneIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getSupabase } from "@/lib/supabase/client";
import { useLang } from "@/lib/useLang";
import type { Journey, JourneyTask, TaskStatus } from "@/modules/journey/engine";
import { COPY } from "@/modules/journey/journey.copy";
import { useJourney } from "@/modules/journey/useJourney";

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

/**
 * How late an open task is. "deadline": its legal deadline has passed (serious).
 * "late": only the recommended date has passed. null: on time, or finished.
 */
export function lateness(t: JourneyTask, today: string): "deadline" | "late" | null {
  if (t.savedStatus === "done" || t.savedStatus === "not_applicable") return null;
  if (t.hardDeadline && t.hardDeadline < today) return "deadline";
  if (t.due < today) return "late";
  return null;
}

/** "By 27 Nov", plus " · Deadline 20 Feb 2027" when there is a legal deadline. */
export function dueLine(task: JourneyTask, lang: "en" | "fr") {
  const t = COPY[lang];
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
  const late = lateness(task, todayIso());
  if (task.savedStatus === "done") return <span className="text-muted-foreground">{t.status.done}</span>;
  if (task.savedStatus === "not_applicable") return <span className="text-muted-foreground">{t.status.not_applicable}</span>;
  return (
    <span className={cn(late === "deadline" ? "text-destructive" : late === "late" ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>
      {task.status === "blocked" ? `${t.status.blocked} · ` : task.status === "in_progress" ? `${t.status.in_progress} · ` : ""}
      {dueLine(task, lang)}
      {late && ` · ${late === "deadline" ? t.deadlinePassed : t.overdue}`}
    </span>
  );
}

/** A group of rows in one rounded card, separated by hairlines (settings-list style). */
export function List({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card", className)}>{children}</ul>;
}

/** One task as a list row, linking to its detail page. */
export function TaskRow({ task }: { task: JourneyTask }) {
  const [lang] = useLang();
  const finished = task.savedStatus === "done" || task.savedStatus === "not_applicable";
  return (
    <li>
      <Link href={`/journey/task/${task.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 active:bg-muted">
        <StatusDot status={task.status} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn("text-[15px] leading-snug font-medium", finished && "text-muted-foreground")}>{task.title[lang]}</span>
          <span className="text-[13px]"><TaskMeta task={task} /></span>
        </span>
        <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground/60" />
      </Link>
    </li>
  );
}

export function ProgressBar({ percent, label, className }: { percent: number | null; label: string; className?: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent ?? 0} className={cn("h-1.5 overflow-hidden rounded-full bg-muted", className)}>
      <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${percent ?? 0}%` }} />
    </div>
  );
}

export function ProgressRing({ percent, size = 72 }: { percent: number | null; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const p = percent ?? 0;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={7} className="stroke-muted" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={7} strokeLinecap="round" className="stroke-brand transition-[stroke-dashoffset] duration-700" strokeDasharray={c} strokeDashoffset={c - (c * p) / 100} />
      </svg>
      <span className="absolute text-base font-semibold tabular-nums">{p}%</span>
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
export function ScreenHeader({ title, sub, back, actions }: { title: string; sub?: React.ReactNode; back?: { href: string; label: string }; actions?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-1">
      {back && (
        <Link href={back.href} className="no-print -ml-1 inline-flex min-h-11 items-center gap-1 self-start text-sm font-medium text-brand">
          <ChevronRightIcon aria-hidden className="size-4 rotate-180" />{back.label}
        </Link>
      )}
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-[26px] leading-tight font-semibold tracking-tight sm:text-3xl">{title}</h1>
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
        <Link href="/timeline" className={cn(buttonVariants({ size: "lg" }), "mt-1 h-11 px-5 font-semibold")}>{t.setup.cta}</Link>
      </div>
    );
  return <>{children(journey)}</>;
}
