"use client";

import { useRef } from "react";
import { Photo } from "@/components/Photo";
import { photo, type Photo as PhotoData } from "@/data/photos";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon, ChevronRightIcon, FileTextIcon, MapPinIcon, MessageCircleQuestionIcon, ShieldAlertIcon, ShoppingBasketIcon, SoupIcon } from "lucide-react";
import { BeforeLeaving } from "@/components/journey/BeforeLeaving";
import { comingSoon } from "@/modules/journey/about";
import { LocalGuide } from "@/components/LocalGuide";
import { JourneyGate, LatePill, List, ProgressRing, SaveStatus, ScreenHeader, SignInCard, TaskRow, dueLine, todayIso } from "@/components/journey/parts";
import { lateness, notOpenYet } from "@/modules/journey/lateness";
import { EntitledCard } from "@/components/journey/EntitledCard";
import { CITIES } from "@/lib/cities";
import { useLang } from "@/lib/useLang";
import { nextTask, overallProgress, upcoming } from "@/modules/journey/engine";
import { STAGE_LABELS } from "@/modules/journey/stages";
import { COPY } from "@/modules/journey/journey.copy";
import { useJourney } from "@/modules/journey/useJourney";
import { CheckIn } from "@/components/journey/CheckIn";
import { useChangeStatus } from "@/components/journey/feedback";
import { COPY as SHELL } from "@/components/app/shell.copy";
import { dayPart, firstName } from "@/lib/userName";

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
  const { data: { profile, about }, user } = useJourney();
  // Signed in: "Good evening, Wise". Guests: "Dashboard".
  const first = firstName(user);
  const title = first ? SHELL[lang].greeting[dayPart(new Date().getHours())](first) : t.home.title;
  const change = useChangeStatus();
  // Steps ticked here stay in "Coming up" until the page is left, so the tick is seen (and can be undone).
  const shown = useRef<Set<string>>(new Set());
  return (
    <JourneyGate>
      {(journey) => {
        const all = overallProgress(journey);
        const next = nextTask(journey);
        const current = journey.stages.find((s) => s.tasks.some((x) => x.savedStatus !== "done" && x.savedStatus !== "not_applicable"));
        // Steps long past a date that was only a recommendation ("When you can") aren't "coming up".
        const fresh = upcoming(journey, todayIso(), 30).filter((x) => x.status !== "blocked" && x.id !== next?.id && lateness(x, todayIso()) !== "anytime").slice(0, 4);
        const kept = journey.tasks.filter((x) => shown.current.has(x.id) && !fresh.includes(x) && x.id !== next?.id);
        const soon = [...kept, ...fresh].sort((a, b) => a.due.localeCompare(b.due));
        shown.current = new Set(soon.map((x) => x.id));
        // Steps not open yet (the tax declaration before April) aren't waiting on another step.
        const waiting = journey.tasks.filter((x) => x.status === "blocked" && !notOpenYet(x)).slice(0, 3);
        const late = next ? lateness(next, todayIso()) : null;
        const nextLate = late === "deadline" || late === "late" ? late : null;
        const actions: { href: string; label: string; Icon: typeof SoupIcon; photo?: PhotoData }[] = [
          { href: "/ask", label: t.home.actions.ask, Icon: MessageCircleQuestionIcon },
          { href: "/documents", label: t.home.actions.documents, Icon: FileTextIcon },
          { href: "/scam", label: t.home.actions.scam, Icon: ShieldAlertIcon },
          { href: "/resources", label: t.home.actions.explore, Icon: MapPinIcon },
          // Food and shops sit side by side at the end; each becomes a photo tile when it has a photo.
          { href: "/resources?c=food", label: t.home.actions.food, Icon: SoupIcon, photo: photo("food") },
          { href: "/resources?c=african,world,budget", label: t.home.actions.shops, Icon: ShoppingBasketIcon, photo: photo("market") },
        ];
        return (
          <div className="flex flex-col gap-6">
            <ScreenHeader
              title={title}
              typed
              sub={<span className="flex flex-wrap items-center gap-x-2">{profile && <span>{CITIES[profile.city].name}</span>}{profile && <span aria-hidden>·</span>}<SaveStatus /></span>}
            />

            {/* Computers: the journey on the left, shortcuts and local help on the right. */}
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-8">
            <div className="flex min-w-0 flex-col gap-6">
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

            {/* Next step: open it, or tick it off right here. */}
            {next && (
              <section aria-labelledby="next-step" key={next.id} className="slide-in flex flex-col gap-3 rounded-3xl bg-brand p-5 text-brand-foreground shadow-sm">
                <span className="flex items-center justify-between gap-2">
                  <span id="next-step" className="text-xs font-semibold tracking-wide uppercase opacity-90">{t.home.next}</span>
                  {nextLate && <span className="rounded-full bg-background"><LatePill kind={nextLate} /></span>}
                </span>
                <Link href={`/journey/task/${next.id}`} className="text-xl leading-snug font-semibold hover:underline">{next.title[lang]}</Link>
                <span className="-mt-1 text-sm opacity-95">{dueLine(next, lang)}</span>
                <span className="flex flex-wrap gap-2">
                  <Link href={`/journey/task/${next.id}`} className="group inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-background px-4 text-sm font-semibold text-brand transition-transform active:scale-[0.97]">
                    {t.home.open}<ArrowRightIcon aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  {next.status !== "blocked" && (
                    <button type="button" onClick={() => change(next, "done")} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ring-1 ring-white/50 transition-[background-color,transform] hover:bg-white/10 active:scale-[0.97]">
                      <CheckIcon aria-hidden className="size-4" strokeWidth={2.5} />{t.home.markDone}
                    </button>
                  )}
                </span>
              </section>
            )}

            <CheckIn journey={journey} skip={next?.id} />

            {about && comingSoon(about) && journey.templateId === "in-france" && <BeforeLeaving />}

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

            {profile && <EntitledCard profile={profile} journey={journey} />}

            </div>

            <div className="flex min-w-0 flex-col gap-6">
            {/* Quick actions */}
            <section aria-labelledby="quick" className="no-print flex flex-col gap-2">
              <SectionTitle id="quick">{t.home.quick}</SectionTitle>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                {actions.map(({ href, label, Icon, photo: pic }) =>
                  pic ? (
                    <Link key={href} href={href} className="group/photo relative flex min-h-32 flex-col justify-between gap-2 overflow-hidden rounded-2xl bg-[#14193a] p-3 text-sm leading-tight font-semibold text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                      <Photo photo={pic} decorative zoom sizes="(min-width: 1280px) 11rem, (min-width: 1024px) 10rem, (min-width: 640px) 33vw, 50vw" />
                      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
                      <span className="relative flex size-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm"><Icon aria-hidden className="size-4.5" /></span>
                      <span className="relative">{label}</span>
                    </Link>
                  ) : (
                    <Link key={href} href={href} className="flex min-h-20 flex-col justify-between gap-2 rounded-2xl border border-border bg-card p-3 text-sm leading-tight font-medium transition-colors hover:bg-muted/50 active:bg-muted">
                      <span className="flex size-8 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon aria-hidden className="size-4.5" /></span>
                      {label}
                    </Link>
                  ),
                )}
              </div>
            </section>

            {profile && <div className="no-print"><LocalGuide city={profile.city} lang={lang} /></div>}
            </div>
            </div>
          </div>
        );
      }}
    </JourneyGate>
  );
}
