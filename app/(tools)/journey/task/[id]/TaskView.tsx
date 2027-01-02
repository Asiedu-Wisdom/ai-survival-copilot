"use client";

import Link from "next/link";
import { ArrowRightIcon, CalendarIcon, CircleHelpIcon, CalendarPlusIcon, ExternalLinkIcon, FileTextIcon, InfoIcon, LinkIcon, ListChecksIcon, MessageCircleQuestionIcon, PencilIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { JourneyGate, LatePill, SaveStatus, ScreenHeader, StatusDot, StatusPill, domain, monthName, niceDate, todayIso } from "@/components/journey/parts";
import { lateness, notOpenYet } from "@/modules/journey/lateness";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/useLang";
import { SAVED_STATUSES, nextTask } from "@/modules/journey/engine";
import { googleCalendarUrl } from "@/modules/journey/timeline";
import { STAGE_LABELS } from "@/modules/journey/stages";
import { whyShown } from "@/modules/journey/reasons";
import { COPY } from "@/modules/journey/journey.copy";
import { useJourney } from "@/modules/journey/useJourney";
import { useChangeStatus } from "@/components/journey/feedback";

/** One row of the details card: icon, small label, content. */
function Detail({ icon: Icon, title, children }: { icon: typeof InfoIcon; title: string; children: React.ReactNode }) {
  return (
    <section className="flex gap-3 px-4 py-4">
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h2 className="text-[13px] font-medium text-muted-foreground">{title}</h2>
        {children}
      </div>
    </section>
  );
}

// 36px tall, with an invisible 44px tap area.
const calChip = "relative inline-flex h-9 items-center gap-1.5 rounded-full bg-brand/10 px-3 text-[13px] font-medium text-brand after:absolute after:-inset-y-1 after:inset-x-0 hover:bg-brand/15";

export function TaskView({ id }: { id: string }) {
  const [lang] = useLang();
  const t = COPY[lang];
  const { data, code, setTaskStatus, setNote, setDocStatus } = useJourney();
  const change = useChangeStatus();

  return (
    <JourneyGate>
      {(journey) => {
        const task = journey.tasks.find((x) => x.id === id);
        if (!task)
          return (
            <div className="flex flex-col gap-4">
              <ScreenHeader back={{ href: "/journey", label: t.tool.journey }} title={t.task.notInJourney} sub={t.task.notInJourneyHint} />
              <Link href="/profile" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 self-start")}><PencilIcon data-icon="inline-start" />{t.journey.edit}</Link>
            </div>
          );

        const byId = new Map(journey.tasks.map((x) => [x.id, x]));
        const why = data.profile ? whyShown(task.id, data.profile, data.about) : null;
        const progress = data.progress[task.id];
        const next = nextTask(journey);
        const nextOther = next && next.id !== task.id ? next : journey.tasks.find((x) => x.id !== task.id && (x.status === "not_started" || x.status === "in_progress"));
        const late = lateness(task, todayIso());
        const finished = task.savedStatus === "done" || task.savedStatus === "not_applicable";
        const readyDocs = task.documents.filter((d) => data.docs[d.id] === "ready").length;

        return (
          <article className="flex flex-col gap-5">
            <ScreenHeader back={{ href: `/journey/${task.stage}`, label: STAGE_LABELS[task.stage][lang] }} title={task.title[lang]} />
            <div className="-mt-2 flex flex-wrap items-center gap-2">
              <StatusPill status={task.status} />
              {(late === "deadline" || late === "late") && <LatePill kind={late} />}
            </div>
            <p className="text-[15px] leading-relaxed">{task.detail[lang]}</p>
            {task.confirm && (
              <div role="note" className="flex gap-2.5 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm leading-snug">
                <CircleHelpIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300" />
                <p><span className="font-semibold">{t.task.toConfirm}</span> {task.confirm[lang]}</p>
              </div>
            )}

            {/* Status */}
            <fieldset className="no-print flex flex-col gap-2">
              <legend className="mb-2 px-1 text-sm font-semibold">{t.task.statusTitle}</legend>
              <div role="radiogroup" aria-label={t.task.statusTitle} className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1 sm:grid-cols-4">
                {SAVED_STATUSES.map((s) => {
                  const on = task.savedStatus === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => change(task, s)}
                      className={cn("flex h-11 items-center justify-center gap-2 rounded-xl px-2 text-sm font-medium transition-colors", on ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
                    >
                      {on && <StatusDot status={s} className="pop size-4 [&_svg]:size-2.5 [&>span]:size-1.5" />}
                      {t.status[s]}
                    </button>
                  );
                })}
              </div>
              {task.savedStatus === "not_applicable" && (
                <label className="mt-1 flex flex-col gap-1.5 px-1 text-sm font-medium">
                  {t.task.naReason}
                  <input
                    className="h-11 rounded-xl border border-input bg-background px-3 text-base font-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    maxLength={200}
                    placeholder={t.task.naPlaceholder}
                    value={progress?.naReason ?? ""}
                    onChange={(e) => setTaskStatus(task.id, "not_applicable", e.target.value)}
                  />
                </label>
              )}
              {task.status === "blocked" && <p className="px-1 text-sm text-muted-foreground">{notOpenYet(task) ? t.statusHelp.notOpen(monthName(task.opensOn!, lang)) : t.statusHelp.blocked}</p>}
            </fieldset>

            {/* Details */}
            <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {why && (
                <Detail icon={InfoIcon} title={t.task.whyShown}>
                  <p className="text-[15px]">{why[lang]}</p>
                </Detail>
              )}

              <Detail icon={CalendarIcon} title={t.task.when}>
                {/* A recommended date long past (no legal deadline): "When you can" instead of the old date. */}
                {late === "anytime" ? <p className="text-[15px] font-semibold">{t.whenYouCan}</p> : <p className="text-[15px]">{t.recommended} <span className="font-semibold">{niceDate(task.due, lang)}</span></p>}
                {task.hardDeadline && <p className={cn("text-[15px]", late === "deadline" && "text-destructive")}>{t.deadline} <span className="font-semibold">{niceDate(task.hardDeadline, lang)}</span></p>}
                {!finished && (
                  <p className="no-print mt-1 flex flex-wrap gap-2">
                    <a className={calChip} href={googleCalendarUrl(task, lang)} target="_blank" rel="noopener noreferrer"><CalendarPlusIcon aria-hidden className="size-3.5" />{t.task.google}</a>
                    {code && <a className={calChip} href={`/api/calendar?s=${code}&id=${task.id}`}><CalendarPlusIcon aria-hidden className="size-3.5" />{t.task.ics}</a>}
                  </p>
                )}
              </Detail>

              <Detail icon={ListChecksIcon} title={t.task.requires}>
                {task.dependencies.length ? (
                  <ul className="flex flex-col">
                    {task.dependencies.map((d) => {
                      const dep = byId.get(d);
                      if (!dep) return null;
                      return (
                        <li key={d}>
                          <Link href={`/journey/task/${d}`} className="flex min-h-11 items-center gap-2.5 text-[15px] hover:underline">
                            <StatusDot status={dep.status} className="size-5 [&_svg]:size-3" />
                            <span className={cn(dep.savedStatus === "done" && "text-muted-foreground")}>{dep.title[lang]}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-[15px] text-muted-foreground">{t.task.requiresNone}</p>
                )}
              </Detail>

              <Detail icon={FileTextIcon} title={task.documents.length ? `${t.task.documents} · ${readyDocs}/${task.documents.length}` : t.task.documents}>
                {task.documents.length ? (
                  <ul className="flex flex-col">
                    {task.documents.map((doc) => {
                      const ready = data.docs[doc.id] === "ready";
                      return (
                        <li key={doc.id}>
                          <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1 text-[15px]">
                            <Checkbox className="size-5 rounded-md" checked={ready} onCheckedChange={(c) => setDocStatus(doc.id, c === true ? "ready" : "needed")} />
                            <span className={cn(ready && "text-muted-foreground line-through")}>{doc.label[lang]}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-[15px] text-muted-foreground">{t.task.documentsNone}</p>
                )}
              </Detail>

              <Detail icon={LinkIcon} title={t.task.source}>
                <a className="src -my-2 inline-flex min-h-11 items-center gap-1 self-start text-[15px] font-medium text-brand" href={task.link} target="_blank" rel="noopener noreferrer">
                  {domain(task.link)}<ExternalLinkIcon aria-hidden className="size-3.5" />
                </a>
                <p className="text-[13px] text-muted-foreground">{task.checked && <>{t.task.checked(niceDate(task.checked, lang))}. </>}{t.task.sourceNote}</p>
              </Detail>
            </div>

            {/* Notes */}
            <label className="no-print flex flex-col gap-2">
              <span className="flex items-baseline justify-between gap-2 px-1">
                <span className="text-sm font-semibold">{t.task.notes}</span>
                <SaveStatus />
              </span>
              <Textarea maxLength={1000} placeholder={t.task.notesPlaceholder} value={progress?.note ?? ""} onChange={(e) => setNote(task.id, e.target.value)} className="min-h-24 rounded-2xl bg-card px-4 py-3" />
              <span className="px-1 text-xs text-muted-foreground">{t.task.notesHint}</span>
            </label>

            {/* Help and next */}
            <div className="no-print flex flex-col gap-2">
              <Link href={`/ask?q=${encodeURIComponent(t.task.askPrompt(task.title[lang]))}`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-12 rounded-2xl bg-card font-semibold")}>
                <MessageCircleQuestionIcon data-icon="inline-start" />{t.task.ask}
              </Link>
              {nextOther ? (
                <Link href={`/journey/task/${nextOther.id}`} className="group flex min-h-16 items-center gap-3 rounded-2xl bg-brand px-4 py-3 text-brand-foreground transition-transform active:scale-[0.99]">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-xs font-semibold tracking-wide uppercase opacity-90">{t.task.next}</span>
                    <span className="leading-snug font-semibold">{nextOther.title[lang]}</span>
                  </span>
                  <ArrowRightIcon aria-hidden className="size-5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ) : (
                <p className="px-1 text-sm text-muted-foreground">{t.task.nextNone}</p>
              )}
            </div>
          </article>
        );
      }}
    </JourneyGate>
  );
}
