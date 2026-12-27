"use client";

import Link from "next/link";
import { ChevronRightIcon, RotateCcwIcon, ShieldCheckIcon, UserRoundIcon } from "lucide-react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { JourneyGate, List, ScreenHeader, SaveStatus, SignInCard, niceDate } from "@/components/journey/parts";
import { CITIES } from "@/lib/cities";
import { getSupabase } from "@/lib/supabase/client";
import { useLang } from "@/lib/useLang";
import { asksScholarship, comingSoon, isSettled, type Guessable } from "@/modules/journey/about";
import { STATUS_LABELS } from "@/modules/journey/timeline";
import { useJourney } from "@/modules/journey/useJourney";
import { T as CHECKLIST } from "../timeline/timeline.copy";
import { COPY } from "../start/start.copy";

type Row = { key: string; label: string; value?: string; edit: string; guessed?: boolean };
type Group = { id: string; title: string; rows: Row[] };

export default function ProfilePage() {
  const [lang] = useLang();
  const t = COPY[lang];
  const p = t.profile;
  const tc = CHECKLIST[lang];
  const { data, user } = useJourney();
  const accounts = !!getSupabase();

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader title={p.title} sub={<span className="flex flex-wrap items-center gap-x-2"><span>{p.sub}</span></span>} />

      <JourneyGate>
        {() => {
          const prof = data.profile!;
          const about = data.about ?? {};
          const coming = comingSoon(about);
          const eu = prof.nationality === "eu";
          const settled = isSettled(prof);
          const g = new Set<Guessable>(about.guessed ?? []);
          // Each row opens its own question (/start?edit=<row>) and comes back here.
          const groups: Group[] = [
            {
              id: "you",
              title: p.groups.you,
              rows: [
                { key: "pathway", label: p.rows.pathway, value: about.pathway ? t.where.options[about.pathway][0] : t.where.options.in_france[0], edit: "where" },
                { key: "nationality", label: p.rows.nationality, value: tc.nat[prof.nationality], edit: "nationality", guessed: g.has("nationality") },
                ...(coming ? [{ key: "residence", label: p.rows.residence, value: about.residenceCountry === "GH" ? t.residence.ghana : undefined, edit: "residence" }] : []),
                { key: "city", label: p.rows.city, value: prof.city === "other" ? t.city.other : CITIES[prof.city].name, edit: "city", guessed: g.has("city") },
                { key: "institution", label: p.rows.institution, value: about.institution, edit: "institution" },
              ],
            },
            {
              id: "visa",
              title: p.groups.visa,
              rows: [
                ...(!eu ? [{ key: "status", label: p.rows.status, value: STATUS_LABELS[prof.status][lang], edit: "permit", guessed: g.has("status") }] : []),
                ...(!settled ? [{ key: "arrival", label: p.rows.arrival, value: niceDate(prof.arrivalDate, lang), edit: "arrival", guessed: g.has("arrival") }] : []),
                ...(coming ? [{ key: "studyStart", label: p.rows.studyStart, value: about.studyStart && niceDate(about.studyStart, lang), edit: "studyStart" }] : []),
                ...(!coming && !eu ? [{ key: "expiry", label: p.rows.expiry, value: prof.permitExpiry && niceDate(prof.permitExpiry, lang), edit: "expiry" }] : []),
              ],
            },
            {
              id: "money",
              title: p.groups.money,
              rows: [
                ...(!coming
                  ? [
                      { key: "housing", label: p.rows.housing, value: tc.h[prof.housing], edit: "housing", guessed: g.has("housing") },
                      { key: "bank", label: p.rows.bank, value: prof.hasBank ? p.yes : p.no, edit: "bank", guessed: g.has("bank") },
                    ]
                  : []),
                ...(asksScholarship(prof, about) ? [{ key: "scholarship", label: p.rows.scholarship, value: prof.crousScholarship ? p.yes : p.no, edit: "scholarship" }] : []),
              ],
            },
          ];
          return (
            <section aria-labelledby="about" className="flex flex-col gap-5">
              <div className="flex items-baseline justify-between gap-3 px-1">
                <h2 id="about" className="sr-only">{p.about}</h2>
                <SaveStatus />
              </div>
              {groups.filter((gr) => gr.rows.length).map((gr) => (
                <div key={gr.id} className="flex flex-col gap-2">
                  <h3 className="px-1 text-base font-semibold">{gr.title}</h3>
                  <List>
                    {gr.rows.map((r) => (
                      <li key={r.key}>
                        <Link href={`/start?edit=${r.edit}`} aria-label={`${r.label}: ${r.value ?? p.notSet}. ${p.edit}`} className="flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/50 active:bg-muted">
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="text-[13px] text-muted-foreground">{r.label}</span>
                            <span className="flex flex-wrap items-center gap-2 text-[15px] leading-snug font-medium">
                              <span className={r.value ? "" : "text-muted-foreground"}>{r.value ?? p.notSet}</span>
                              {r.guessed && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">{p.guessed}</span>}
                            </span>
                          </span>
                          <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground/60" />
                        </Link>
                      </li>
                    ))}
                  </List>
                </div>
              ))}
              <Link href="/start?redo=1" className="inline-flex min-h-11 items-center gap-2 self-start px-1 text-sm font-medium text-brand">
                <RotateCcwIcon aria-hidden className="size-4" />{p.redo}
              </Link>
            </section>
          );
        }}
      </JourneyGate>

      <section aria-labelledby="lang" className="flex flex-col gap-2">
        <h2 id="lang" className="px-1 text-base font-semibold">{p.language}</h2>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
          <span className="text-[15px] font-medium">{lang === "fr" ? "Français" : "English"}</span>
          <LanguageToggle />
        </div>
      </section>

      {accounts && (
        <section aria-labelledby="account" className="flex flex-col gap-2">
          <h2 id="account" className="px-1 text-base font-semibold">{p.account}</h2>
          {user ? (
            <List>
              <li>
                <Link href="/account" className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 active:bg-muted">
                  <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand"><UserRoundIcon className="size-5" /></span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[15px] font-medium">{p.manage}</span>
                    <span className="truncate text-[13px] text-muted-foreground">{p.signedInAs(user.email ?? "")}</span>
                  </span>
                  <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground/60" />
                </Link>
              </li>
            </List>
          ) : (
            <SignInCard next="/profile" />
          )}
        </section>
      )}

      <Link href="/privacy" className="inline-flex min-h-11 items-center gap-2 self-start px-1 text-sm text-muted-foreground hover:text-foreground">
        <ShieldCheckIcon aria-hidden className="size-4" />{p.privacy}
      </Link>
    </div>
  );
}
