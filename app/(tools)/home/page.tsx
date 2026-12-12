"use client";

import Link from "next/link";
import { ArrowRightIcon, ChevronRightIcon, FileTextIcon, MapPinIcon, MessageCircleQuestionIcon, ShieldAlertIcon } from "lucide-react";
import { LocalGuide } from "@/components/LocalGuide";
import { JourneyGate, LatePill, List, ProgressRing, SaveStatus, ScreenHeader, SignInCard, TaskRow, dueLine, lateness, todayIso } from "@/components/journey/parts";
import { CITIES } from "@/lib/cities";
import { useLang } from "@/lib/useLang";
import { nextTask, overallProgress, upcoming } from "@/modules/journey/engine";
import { STAGE_LABELS } from "@/modules/journey/stages";
import { COPY } from "@/modules/journey/journey.copy";
import { useJourney } from "@/modules/journey/useJourney";

function SectionTitle({ id, children, href, linkLabel }: { id: string; children: React.ReactNode; href?: string; linkLabel?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-1">
      <h2 id={id} className="text-base font-semibold">{children}</h2>
      {href && <Link href={href} className="shrink-0 text-sm font-medium text-brand">{linkLabel}</Link>}
    </div>
  );
}

export default function HomePage() {
  const [lang] = useLang();
  const t = COPY[lang];
  const { data: { profile } } = useJourney();
  return (
    <JourneyGate>
      {(journey) => {
        const all = overallProgress(journey);
        const next = nextTask(journey);
        const current = journey.stages.find((s) => s.tasks.some((x) => x.savedStatus !== "done" && x.savedStatus !== "not_applicable"));
        const soon = upcoming(journey, todayIso(), 30).filter((x) => x.status !== "blocked" && x.id !== next?.id).slice(0, 4);
        const waiting = journey.tasks.filter((x) => x.status === "blocked").slice(0, 3);
        const nextLate = next ? lateness(next, todayIso()) : null;
        const actions = [
          { href: "/ask", label: t.home.actions.ask, Icon: MessageCircleQuestionIcon },
          { href: "/documents", label: t.home.actions.documents, Icon: FileTextIcon },
          { href: "/scam", label: t.home.actions.scam, Icon: ShieldAlertIcon },
          { href: "/resources", label: t.home.actions.explore, Icon: MapPinIcon },
        ];
        return (
          <div className="flex flex-col gap-6">
            <ScreenHeader
              title={t.home.title}
              sub={<span className="flex flex-wrap items-center gap-x-2">{profile && <span>{CITIES[profile.city].name}</span>}{profile && <span aria-hidden>·</span>}<SaveStatus /></span>}
            />

            {/* Progress */}
            <section aria-label={t.home.overall(all.done, all.total)} className="flex items-center gap-4 rounded-3xl border border-border bg-card p-4">
              <ProgressRing percent={all.percent} />
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="font-semibold">{t.home.overall(all.done, all.total)}</p>
                {current ? (
                  <Link href={`/journey/${current.id}`} className="group text-sm text-muted-foreground">
                    {t.home.currentStage}{" "}
                    <span className="font-medium whitespace-nowrap text-foreground group-hover:underline">
                      {STAGE_LABELS[current.id][lang]}<ChevronRightIcon aria-hidden className="ml-0.5 inline size-3.5 align-[-2px]" />
                    </span>
                  </Link>
                ) : (
                  <p className="text-sm text-muted-foreground">{t.home.allDone}</p>
                )}
              </div>
            </section>

            {/* Next step */}
            {next && (
              <section aria-labelledby="next-step">
                <Link href={`/journey/task/${next.id}`} className="group flex flex-col gap-3 rounded-3xl bg-brand p-5 text-brand-foreground shadow-sm transition-transform active:scale-[0.99]">
                  <span className="flex items-center justify-between gap-2">
                    <span id="next-step" className="text-xs font-semibold tracking-wide uppercase opacity-80">{t.home.next}</span>
                    {nextLate && <span className="rounded-full bg-white"><LatePill kind={nextLate} /></span>}
                  </span>
                  <span className="text-xl leading-snug font-semibold">{next.title[lang]}</span>
                  <span className="-mt-1 text-sm opacity-85">{dueLine(next, lang)}</span>
                  <span className="flex">
                    <span className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-white px-4 text-sm font-semibold text-brand">
                      {t.home.open}<ArrowRightIcon aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </Link>
              </section>
            )}

            <SignInCard next="/home" />

            {/* Coming up */}
            <section aria-labelledby="deadlines" className="flex flex-col gap-2">
              <SectionTitle id="deadlines" href="/journey" linkLabel={t.home.seeAll}>{t.home.deadlines}</SectionTitle>
              {soon.length ? <List>{soon.map((x) => <TaskRow key={x.id} task={x} />)}</List> : <p className="px-1 text-sm text-muted-foreground">{t.home.noDeadlines}</p>}
            </section>

            {waiting.length > 0 && (
              <section aria-labelledby="waiting" className="flex flex-col gap-2">
                <SectionTitle id="waiting">{t.home.waiting}</SectionTitle>
                <List>{waiting.map((x) => <TaskRow key={x.id} task={x} />)}</List>
              </section>
            )}

            {/* Quick actions */}
            <section aria-labelledby="quick" className="no-print flex flex-col gap-2">
              <SectionTitle id="quick">{t.home.quick}</SectionTitle>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {actions.map(({ href, label, Icon }) => (
                  <Link key={href} href={href} className="flex min-h-20 flex-col justify-between gap-2 rounded-2xl border border-border bg-card p-3 text-sm leading-tight font-medium transition-colors hover:bg-muted/50 active:bg-muted">
                    <span className="flex size-8 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon aria-hidden className="size-4.5" /></span>
                    {label}
                  </Link>
                ))}
              </div>
            </section>

            {profile && <div className="no-print"><LocalGuide city={profile.city} lang={lang} /></div>}
          </div>
        );
      }}
    </JourneyGate>
  );
}
