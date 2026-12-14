"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, CheckIcon, ChevronLeftIcon, InfoIcon } from "lucide-react";
import { BeforeLeaving } from "@/components/journey/BeforeLeaving";
import { LanguageToggle } from "@/components/LanguageToggle";
import { List, StatusDot, ScreenHeader, dueLine } from "@/components/journey/parts";
import { buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CITIES, CITY_IDS, type CityId } from "@/lib/cities";
import { getStoredCity } from "@/lib/useCity";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { comingSoon, type About, type Guessable, type Pathway } from "@/modules/journey/about";
import { buildJourney } from "@/modules/journey/engine";
import { STAGE_LABELS } from "@/modules/journey/stages";
import { STATUS_LABELS, type Housing, type Nationality, type Profile, type Status } from "@/modules/journey/timeline";
import { useJourney } from "@/modules/journey/useJourney";
import { T as CHECKLIST } from "../timeline/timeline.copy";
import { COPY } from "./start.copy";

const today = () => new Date().toISOString().slice(0, 10);
const DEFAULT: Profile = { city: "lille", nationality: "other", status: "vls-ts-student", housing: "crous", hasBank: false, arrivalDate: today(), crousScholarship: false };

type StepId = "where" | "nationality" | "residence" | "permit" | "city" | "situation" | "dates";

/** The questions that apply, in order. Students coming soon skip the permit and situation questions. */
function stepsFor(about: About, p: Profile): StepId[] {
  if (comingSoon(about)) return ["where", "nationality", "residence", "city", "dates"];
  return ["where", "nationality", ...(p.nationality === "eu" ? [] : ["permit" as const]), "city", "situation", "dates"];
}
/** Renewal and job-search permits: the student is settled, so the journey is planned from today. */
const settled = (p: Profile) => p.nationality !== "eu" && (p.status === "student-renewal" || p.status === "aps");
/** The answers that matter for this student, so an unanswered one is flagged as guessed. */
function relevant(about: About, p: Profile): Guessable[] {
  const g: Guessable[] = ["nationality", "city"];
  if (p.nationality !== "eu") g.push("status");
  if (!comingSoon(about)) g.push("situation");
  if (!settled(p)) g.push("arrival");
  return g;
}

/** Big tappable answers. A tap answers and moves on. */
function Options<V extends string>({ value, options, onPick, label }: { value?: V; options: { v: V; title: string; hint?: string }[]; onPick: (v: V) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-2">
      {options.map((o) => {
        const on = value === o.v;
        return (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(o.v)}
            className={cn(
              "flex min-h-14 items-center gap-3 rounded-2xl border bg-card px-4 py-3 text-left transition-[border-color,background-color,transform] active:scale-[0.99]",
              on ? "border-brand bg-brand/5 ring-1 ring-brand" : "border-border hover:bg-muted/50",
            )}
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[15px] leading-snug font-medium">{o.title}</span>
              {o.hint && <span className="text-[13px] leading-snug text-muted-foreground">{o.hint}</span>}
            </span>
            <span aria-hidden className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors", on ? "border-brand bg-brand text-brand-foreground" : "border-border")}>
              {on && <CheckIcon className="size-3.5" strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const field = "h-12 w-full rounded-xl border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export default function StartPage() {
  const [lang] = useLang();
  const t = COPY[lang];
  const tc = CHECKLIST[lang];
  const router = useRouter();
  const { loaded, data, setProfile } = useJourney();

  const [profile, setDraft] = useState<Profile>(DEFAULT);
  const [about, setAbout] = useState<About>({});
  /** Answers given in this session (or kept from before when editing). Unanswered relevant ones count as guessed. */
  const [answered, setAnswered] = useState<Set<Guessable>>(new Set());
  const [unsureArrival, setUnsureArrival] = useState(false);
  const [step, setStep] = useState<StepId | "preview">("where");
  /** ?edit=<question>: change one answer from Profile, then go back there. */
  const [editOnly, setEditOnly] = useState<StepId | null>(null);
  const [show, setShow] = useState(false);
  const decided = useRef(false);

  useEffect(() => {
    if (!loaded || decided.current) return;
    decided.current = true;
    const q = new URLSearchParams(window.location.search);
    const edit = q.get("edit") as StepId | null;
    const redo = q.has("redo");
    if (data.profile && !edit && !redo) {
      router.replace("/home");
      return;
    }
    if (data.profile) {
      setDraft(data.profile);
      const a = data.about ?? {};
      setAbout(a);
      const guessed = new Set(a.guessed ?? []);
      setAnswered(new Set((["nationality", "status", "city", "situation", "arrival"] as Guessable[]).filter((g) => !guessed.has(g))));
    } else {
      const c = getStoredCity();
      if (c) setDraft((p) => ({ ...p, city: c }));
    }
    if (edit) {
      setEditOnly(edit);
      setStep(edit);
    }
    setShow(true);
  }, [loaded, data.profile, data.about, router]);

  const steps = stepsFor(about, profile);
  const idx = step === "preview" ? steps.length : steps.indexOf(step);
  const set = (patch: Partial<Profile>) => setDraft((p) => ({ ...p, ...patch }));
  const mark = (g: Guessable, ok = true) => setAnswered((s) => { const n = new Set(s); if (ok) n.add(g); else n.delete(g); return n; });

  /** The profile and onboarding answers as they'll be saved. */
  function finalise(p = profile, a = about, ans = answered): { profile: Profile; about: About } {
    let out = { ...p };
    if (comingSoon(a)) out = { ...out, housing: "none", hasBank: false };
    if (settled(out)) out.arrivalDate = today();
    const guessed = relevant(a, out).filter((g) => !ans.has(g));
    return { profile: out, about: { ...a, guessed: guessed.length ? guessed : undefined } };
  }

  function save(p = profile, a = about, ans = answered) {
    const f = finalise(p, a, ans);
    setProfile(f.profile, f.about);
    return f;
  }

  /** After an answer: in edit mode save and go back to Profile; otherwise go to the next question. */
  function advance(p = profile, a = about, ans = answered) {
    if (editOnly) {
      save(p, a, ans);
      router.push("/profile");
      return;
    }
    const list = stepsFor(a, p);
    const i = list.indexOf(step as StepId);
    setStep(i >= 0 && i < list.length - 1 ? list[i + 1] : "preview");
    window.scrollTo({ top: 0 });
  }
  // Answers that move on by themselves: give the tick a moment to show.
  const pick = (fn: () => { p?: Profile; a?: About; ans?: Set<Guessable> }) => {
    const r = fn();
    setTimeout(() => advance(r.p ?? profile, r.a ?? about, r.ans ?? answered), 180);
  };
  const withAnswer = (g: Guessable, ok = true) => { const n = new Set(answered); if (ok) n.add(g); else n.delete(g); setAnswered(n); return n; };

  function finish() {
    save();
    const task = new URLSearchParams(window.location.search).get("task");
    router.push(task ? `/journey/task/${encodeURIComponent(task)}` : "/home");
  }

  const preview = useMemo(() => {
    if (step !== "preview") return null;
    const f = finalise();
    return { ...f, journey: buildJourney(f.profile, data.progress) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, profile, about, answered, data.progress]);

  if (!show) return <div aria-busy="true" className="min-h-[60vh]" />;

  // ---------- Preview ----------
  if (step === "preview" && preview) {
    const { journey, about: a } = preview;
    const first = journey.tasks.filter((x) => x.savedStatus !== "done" && x.savedStatus !== "not_applicable").slice(0, 3);
    return (
      <div className="flex flex-col gap-5">
        <ScreenHeader title={t.preview.title} sub={t.preview.sub} />
        <ol className="flex flex-col gap-2">
          {journey.stages.filter((s) => s.tasks.length).map((s, i) => (
            <li key={s.id} className="slide-in flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3" style={{ animationDelay: `${i * 90}ms` }}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-brand-foreground">{i + 1}</span>
              <span className="flex-1 font-medium">{STAGE_LABELS[s.id][lang]}</span>
              <span className="text-sm text-muted-foreground tabular-nums">{t.preview.steps(s.tasks.length)}</span>
            </li>
          ))}
        </ol>
        {comingSoon(a) && <BeforeLeaving />}
        {first.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="px-1 text-base font-semibold">{t.preview.firstSteps}</h2>
            <List>
              {first.map((x) => (
                <li key={x.id} className="flex items-center gap-3 px-4 py-3">
                  <StatusDot status={x.status} />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[15px] leading-snug font-medium">{x.title[lang]}</span>
                    <span className="text-[13px] text-muted-foreground">{dueLine(x, lang)}</span>
                  </span>
                </li>
              ))}
            </List>
          </section>
        )}
        {a.guessed?.length ? (
          <p className="flex gap-2.5 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm leading-snug">
            <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300" />
            <span>{t.preview.guessed} <strong>{a.guessed.map((g) => t.guessedLabel[g]).join(", ")}</strong>. {t.preview.guessedHint}</span>
          </p>
        ) : null}
        <div className="flex flex-col gap-2">
          <button type="button" onClick={finish} className={cn(buttonVariants({ size: "lg" }), "h-12 rounded-2xl text-base font-semibold")}>
            {t.preview.start}<ArrowRightIcon data-icon="inline-end" />
          </button>
          <button type="button" onClick={() => setStep("where")} className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "h-11")}>{t.preview.edit}</button>
        </div>
      </div>
    );
  }

  // ---------- Questions ----------
  const current = step as StepId;
  const coming = comingSoon(about);
  const title = {
    where: t.where.q, nationality: t.nationality.q, residence: t.residence.q, permit: t.permit.q,
    city: t.city.q, situation: t.situation.q, dates: t.dates.q,
  }[current];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          {idx > 0 && !editOnly ? (
            <button type="button" onClick={() => setStep(steps[idx - 1])} className="-ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm font-medium text-brand">
              <ChevronLeftIcon aria-hidden className="size-4" />{t.back}
            </button>
          ) : editOnly ? (
            <Link href="/profile" className="-ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm font-medium text-brand"><ChevronLeftIcon aria-hidden className="size-4" />{t.profile.title}</Link>
          ) : <span />}
          {!editOnly && <span className="text-xs text-muted-foreground tabular-nums">{t.step(idx + 1, steps.length)}</span>}
        </div>
        {!editOnly && (
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${((idx + 1) / steps.length) * 100}%` }} />
          </div>
        )}
      </div>

      {current === "where" && !editOnly && (
        <header className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-[26px] leading-tight font-semibold tracking-tight">{t.title}</h1>
            <LanguageToggle className="shrink-0 app:hidden md:hidden" />
          </div>
          <p className="text-sm text-muted-foreground">{t.sub}</p>
        </header>
      )}

      {/* key: each question slides in */}
      <section key={current} className="slide-in flex flex-col gap-4" aria-labelledby="question">
        <h2 id="question" className={cn("leading-snug font-semibold", current === "where" && !editOnly ? "text-lg" : "text-[26px] tracking-tight")}>{title}</h2>

        {current === "where" && (
          <Options<Pathway>
            label={title}
            value={about.pathway}
            options={(["in_france", "exchange", "independent", "unsure"] as Pathway[]).map((v) => ({ v, title: t.where.options[v][0], hint: t.where.options[v][1] }))}
            onPick={(v) => pick(() => { const a = { ...about, pathway: v }; setAbout(a); return { a }; })}
          />
        )}

        {current === "nationality" && (
          <Options<Nationality>
            label={title}
            value={answered.has("nationality") ? profile.nationality : undefined}
            options={(["ghanaian", "other", "algerian", "eu"] as Nationality[]).map((v) => ({ v, title: tc.nat[v] }))}
            onPick={(v) => pick(() => { const p = { ...profile, nationality: v }; setDraft(p); return { p, ans: withAnswer("nationality") }; })}
          />
        )}

        {current === "residence" && (
          <Options<"GH" | "other" | "unsure">
            label={title}
            value={about.residenceCountry === "GH" ? "GH" : undefined}
            options={[{ v: "GH", title: t.residence.ghana }, { v: "other", title: t.residence.other }, { v: "unsure", title: t.notSure }]}
            onPick={(v) => pick(() => { const a: About = { ...about, residenceCountry: v === "GH" ? "GH" : undefined }; setAbout(a); return { a }; })}
          />
        )}

        {current === "permit" && (
          <Options<Status | "unsure">
            label={title}
            value={answered.has("status") ? profile.status : undefined}
            options={[...(Object.keys(STATUS_LABELS) as Status[]).map((v) => ({ v, title: STATUS_LABELS[v][lang] })), { v: "unsure" as const, title: t.notSure }]}
            onPick={(v) => pick(() => {
              if (v === "unsure") { const p = { ...profile, status: "vls-ts-student" as Status }; setDraft(p); return { p, ans: withAnswer("status", false) }; }
              const p = { ...profile, status: v }; setDraft(p); return { p, ans: withAnswer("status") };
            })}
          />
        )}

        {current === "city" && (
          <Options<CityId | "unsure">
            label={title}
            value={answered.has("city") ? profile.city : undefined}
            options={[...CITY_IDS.filter((c) => c !== "other").map((c) => ({ v: c, title: CITIES[c].name })), { v: "other" as CityId, title: t.city.other }, { v: "unsure" as const, title: t.notSure }]}
            onPick={(v) => pick(() => {
              if (v === "unsure") { const p = { ...profile, city: "other" as CityId }; setDraft(p); return { p, ans: withAnswer("city", false) }; }
              const p = { ...profile, city: v }; setDraft(p); return { p, ans: withAnswer("city") };
            })}
          />
        )}

        {current === "situation" && (
          <>
            <Options<Housing>
              label={t.situation.housing}
              value={answered.has("situation") ? profile.housing : undefined}
              options={(Object.keys(tc.h) as Housing[]).map((v) => ({ v, title: tc.h[v] }))}
              onPick={(v) => { set({ housing: v }); mark("situation"); }}
            />
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">{t.situation.bank}</p>
              <div role="radiogroup" aria-label={t.situation.bank} className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
                {([true, false] as const).map((v) => (
                  <button key={String(v)} type="button" role="radio" aria-checked={profile.hasBank === v} onClick={() => { set({ hasBank: v }); mark("situation"); }}
                    className={cn("h-11 rounded-xl text-sm font-medium transition-colors", profile.hasBank === v ? "bg-background shadow-sm" : "text-muted-foreground")}>
                    {v ? t.situation.yes : t.situation.no}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {current === "dates" && (
          <div className="flex flex-col gap-5">
            {!settled(profile) && (
              <div className="flex flex-col gap-2">
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  {coming ? t.dates.arrivalComing : t.dates.arrival}
                  <input className={field} type="date" disabled={unsureArrival} value={profile.arrivalDate}
                    onChange={(e) => { set({ arrivalDate: e.target.value || today() }); mark("arrival"); }} />
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
                  <Checkbox checked={unsureArrival} onCheckedChange={(c) => {
                    const on = c === true;
                    setUnsureArrival(on);
                    mark("arrival", !on);
                    if (on) set({ arrivalDate: about.studyStart ?? today() });
                  }} />
                  {t.dates.arrivalUnsure}
                </label>
              </div>
            )}
            {coming && (
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {t.dates.studyStart}
                <input className={field} type="date" value={about.studyStart ?? ""} onChange={(e) => {
                  const studyStart = e.target.value || undefined;
                  setAbout((a) => ({ ...a, studyStart }));
                  if (unsureArrival && studyStart) set({ arrivalDate: studyStart });
                }} />
              </label>
            )}
            {!coming && profile.nationality !== "eu" && (
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {t.dates.expiry}
                <input className={field} type="date" value={profile.permitExpiry ?? ""} onChange={(e) => set({ permitExpiry: e.target.value || undefined })} />
                <span className="text-xs font-normal text-muted-foreground">{t.dates.expiryHint}</span>
              </label>
            )}
            {!coming && (profile.nationality === "eu" || profile.status === "vls-ts-student" || profile.status === "student-renewal") && (
              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox checked={profile.crousScholarship} onCheckedChange={(c) => set({ crousScholarship: c === true })} />
                {t.dates.scholarship}
              </label>
            )}
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t.dates.institution}
              <input className={field} maxLength={200} placeholder={t.dates.institutionHint} value={about.institution ?? ""} onChange={(e) => setAbout((a) => ({ ...a, institution: e.target.value || undefined }))} />
            </label>
          </div>
        )}
      </section>

      {(current === "situation" || current === "dates") && (
        <button type="button" onClick={() => advance()} className={cn(buttonVariants({ size: "lg" }), "h-12 rounded-2xl text-base font-semibold")}>
          {editOnly ? t.saved : t.next}<ArrowRightIcon data-icon="inline-end" />
        </button>
      )}
      {current !== "where" && !editOnly && (
        <button type="button" onClick={() => setStep("preview")} className="self-center px-3 py-2 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          {t.skipRest}
        </button>
      )}
    </div>
  );
}
