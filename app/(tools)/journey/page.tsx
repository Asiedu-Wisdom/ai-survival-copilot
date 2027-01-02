"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarPlusIcon, CheckIcon, FileTextIcon, LinkIcon, PencilIcon, PrinterIcon } from "lucide-react";
import { JourneyGate, List, ProgressBar, SaveStatus, ScreenHeader, SignInCard, TaskRow, niceDate, todayIso } from "@/components/journey/parts";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/useLang";
import { overallProgress } from "@/modules/journey/engine";
import { STAGE_LABELS } from "@/modules/journey/stages";
import { COPY } from "@/modules/journey/journey.copy";
import { useJourney } from "@/modules/journey/useJourney";
import { RouteNote } from "@/components/journey/RouteNote";

const chip = "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-muted/60 active:bg-muted";

export default function JourneyPage() {
  const [lang] = useLang();
  const t = COPY[lang];
  const { code, data } = useJourney();
  const [notice, setNotice] = useState("");

  async function share() {
    if (!code) return;
    const url = `${window.location.origin}/timeline#s=${code}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: t.journey.title, text: t.journey.shareHint, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNotice(t.journey.copied);
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setNotice(url);
    }
  }

  return (
    <JourneyGate>
      {(journey) => {
        const all = overallProgress(journey);
        return (
          <div className="flex flex-col gap-5">
            <ScreenHeader
              title={t.journey.title}
              sub={<span className="flex flex-col gap-0.5"><span>{t.journey.sub}</span><span className="flex flex-wrap items-center gap-x-2"><span>{t.home.overall(all.done, all.total)}</span><span aria-hidden>·</span><SaveStatus /></span></span>}
            />

            <div className="no-print -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
              <Link href="/documents" className={chip}><FileTextIcon aria-hidden className="size-4 text-muted-foreground" />{t.journey.documents}</Link>
              <Link href="/profile" className={chip}><PencilIcon aria-hidden className="size-4 text-muted-foreground" />{t.journey.edit}</Link>
              <a className={chip} href={`/api/calendar?s=${code}`} title={t.journey.calAllLong}><CalendarPlusIcon aria-hidden className="size-4 text-muted-foreground" />{t.journey.calAll}</a>
              <button type="button" className={chip} onClick={share} title={t.journey.shareLong}><LinkIcon aria-hidden className="size-4 text-muted-foreground" />{t.journey.share}</button>
              <button type="button" className={chip} onClick={() => window.print()}><PrinterIcon aria-hidden className="size-4 text-muted-foreground" />{t.journey.print}</button>
            </div>
            {notice && <p role="status" className="no-print rounded-2xl bg-muted/60 px-4 py-3 text-sm break-all">{notice}</p>}

            <SignInCard next="/journey" />
            {journey.archived.length > 0 && <p className="px-1 text-sm text-muted-foreground">{t.journey.archived(journey.archived.length)}</p>}

            <ol className="relative flex flex-col gap-7">
              {/* the line that joins the stage numbers */}
              <span aria-hidden className="absolute top-4 bottom-4 left-[15px] w-px bg-border" />
              {/* Stages with no step for this student are hidden (settled students have no "first weeks"). */}
              {journey.stages.filter((s) => s.tasks.length).map((stage, i) => {
                const complete = stage.total > 0 && stage.done === stage.total;
                const label = STAGE_LABELS[stage.id][lang];
                return (
                  <li key={stage.id} className="relative flex flex-col gap-3 pl-11">
                    <span aria-hidden className={cn("absolute top-0 left-0 flex size-8 items-center justify-center rounded-full text-sm font-semibold ring-4 ring-background", complete ? "bg-brand text-brand-foreground" : "border-2 border-brand bg-background text-brand")}>
                      {complete ? <CheckIcon className="size-4" strokeWidth={3} /> : i + 1}
                    </span>
                    <div className="flex min-h-8 flex-col justify-center gap-1.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <h2 className="text-lg leading-tight font-semibold">
                          <Link href={`/journey/${stage.id}`} className="hover:underline">{label}</Link>
                        </h2>
                        {stage.total > 0 && <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{t.journey.stageProgress(stage.done, stage.total)}</span>}
                      </div>
                      {stage.total > 0 && <ProgressBar percent={stage.percent} label={`${label}: ${t.journey.stageProgress(stage.done, stage.total)}`} />}
                    </div>
                    {/* The first stage says why the steps before departure look this way (the route). */}
                    {i === 0 && data.profile && <RouteNote profile={data.profile} about={data.about ?? {}} />}
                    {stage.tasks.length ? <List>{stage.tasks.map((task) => <TaskRow key={task.id} task={task} />)}</List> : <p className="text-sm text-muted-foreground">{t.journey.emptyStage}</p>}
                  </li>
                );
              })}
            </ol>
            <p className="print-only text-xs text-muted-foreground">Survival Copilot · {niceDate(todayIso(), lang)}</p>
          </div>
        );
      }}
    </JourneyGate>
  );
}
