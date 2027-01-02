"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, ChevronLeftIcon, InfoIcon } from "lucide-react";
import { BeforeLeaving } from "@/components/journey/BeforeLeaving";
import { List, StatusDot, ScreenHeader, dueLine } from "@/components/journey/parts";
import { buttonVariants } from "@/components/ui/button";
import { CheckRow, CountryPicker, DateField, Options, TextField, YesNo } from "@/components/journey/fields";
import { RouteNote } from "@/components/journey/RouteNote";
import { EntitledCard } from "@/components/journey/EntitledCard";
import { useFeedback } from "@/components/journey/feedback";
import { CITIES, CITY_IDS, type CityId } from "@/lib/cities";
import { getStoredCity } from "@/lib/useCity";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { GUESSABLE, asksScholarship, comingSoon, isSettled, type About, type Guessable, type Pathway } from "@/modules/journey/about";
import { buildJourney, type ProgressMap } from "@/modules/journey/engine";
import { alreadyList as listFor, withTicks } from "@/modules/journey/already";
import { needsCountry } from "@/modules/journey/abroad";
import { STAGE_LABELS } from "@/modules/journey/stages";
import { STATUS_LABELS, academicYear, type Housing, type Nationality, type Profile, type Status } from "@/modules/journey/timeline";
import { useJourney } from "@/modules/journey/useJourney";
import { T as CHECKLIST } from "../timeline/timeline.copy";
import { COPY } from "./start.copy";

const today = () => new Date().toISOString().slice(0, 10);
const DEFAULT: Profile = { city: "lille", nationality: "other", status: "vls-ts-student", housing: "crous", hasBank: false, arrivalDate: today(), crousScholarship: false };

/** Setup questions. "situation" and "dates" group several answers; "already" ticks the steps done. */
type SetupStep = "where" | "nationality" | "residence" | "permit" | "city" | "situation" | "dates" | "already";
/** One Profile row changed on its own (/start?edit=<id>). */
type RowStep = "housing" | "bank" | "institution" | "arrival" | "studyStart" | "expiry" | "scholarship";
type StepId = SetupStep | RowStep;
const EDIT_STEPS: StepId[] = ["where", "nationality", "residence", "permit", "city", "situation", "dates", "already", "housing", "bank", "institution", "arrival", "studyStart", "expiry", "scholarship"];
/** Questions answered by a tap: in edit mode the tap saves and goes back to Profile. */
const TAP_STEPS: StepId[] = ["where", "nationality", "residence", "permit", "city", "housing", "bank", "scholarship"];

/** A card or a job-search permit: the student is settled, so the journey is planned from today. */
const settled = isSettled;

/**
 * The profile as it will be saved. Students coming soon have no housing or bank yet. A student who
 * becomes settled is planned from today; one whose saved profile was already settled keeps that
 * date, so due dates don't slide each time an answer changes.
 */
function finalProfile(p: Profile, a: About, saved: Profile | null): Profile {
  let out = { ...p };
  if (comingSoon(a)) out = { ...out, housing: "none", hasBank: false };
  if (settled(out) && !(saved && settled(saved))) out.arrivalDate = today();
  return out;
}

/** The steps "What have you already done?" lists for these answers (modules/journey/already.ts). */
const alreadyList = (p: Profile, progress: ProgressMap) => listFor(p, progress, today());

/**
 * The questions that apply, in order. Students coming soon skip the permit and situation questions,
 * and EU citizens skip "Where do you live now?" (no visa, whatever the country). Students already
 * here end with "What have you already done?" when there is something to tick.
 */
function stepsFor(about: About, p: Profile, progress: ProgressMap): SetupStep[] {
  if (comingSoon(about)) return ["where", "nationality", ...(p.nationality === "eu" ? [] : ["residence" as const]), "city", "dates"];
  const list: SetupStep[] = ["where", "nationality", ...(p.nationality === "eu" ? [] : ["permit" as const]), "city", "situation", "dates"];
  return alreadyList(p, progress).length ? [...list, "already"] : list;
}
/** The answers that matter for this student, so an unanswered one is flagged as guessed. */
function relevant(about: About, p: Profile): Guessable[] {
  const g: Guessable[] = ["nationality", "city"];
  if (p.nationality !== "eu") g.push("status");
  if (!comingSoon(about)) g.push("housing", "bank");
  if (!settled(p)) g.push("arrival");
  return g;
}

export default function StartPage() {
  const [lang] = useLang();
  const t = COPY[lang];
  const tc = CHECKLIST[lang];
  const router = useRouter();
  const { loaded, data, setProfile, setTaskStatus } = useJourney();
  const { toast } = useFeedback();

  const [profile, setDraft] = useState<Profile>(DEFAULT);
  const [about, setAbout] = useState<About>({});
  /** Answers given in this session (or kept from before when editing). Unanswered relevant ones count as guessed. */
  const [answered, setAnswered] = useState<Set<Guessable>>(new Set());
  const [unsureArrival, setUnsureArrival] = useState(false);
  const [step, setStep] = useState<StepId | "preview">("where");
  /** ?edit=<question>: change one answer from Profile, then go back there. */
  const [editOnly, setEditOnly] = useState<StepId | null>(null);
  const [show, setShow] = useState(false);
  /** Ticks of "What have you already done?". Null until changed: then the steps saved as done are ticked. */
  const [ticks, setTicks] = useState<Set<string> | null>(null);
  const decided = useRef(false);

  useEffect(() => {
    if (!loaded || decided.current) return;
    decided.current = true;
    const q = new URLSearchParams(window.location.search);
    const asked = q.get("edit") as StepId | null;
    const edit = asked && EDIT_STEPS.includes(asked) ? asked : null;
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
      setAnswered(new Set(GUESSABLE.filter((g) => !guessed.has(g))));
      // Arrival date unknown at setup: the edit opens with "I don't know the date" ticked.
      if (guessed.has("arrival")) setUnsureArrival(true);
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

  const steps = stepsFor(about, finalProfile(profile, about, data.profile), data.progress);
  // The "already done" list for the current answers. Ticks for steps no longer in it don't count.
  const already = useMemo(() => (comingSoon(about) ? [] : alreadyList(finalProfile(profile, about, data.profile), data.progress)), [profile, about, data.profile, data.progress]);
  const ticked = new Set(ticks ? already.filter((x) => ticks.has(x.id)).map((x) => x.id) : already.filter((x) => x.savedStatus === "done").map((x) => x.id));
  const tick = (ids: string[], on: boolean) => setTicks(() => {
    const n = new Set(ticked);
    for (const id of ids) if (on) n.add(id); else n.delete(id);
    return n;
  });
  const idx = step === "preview" ? steps.length : steps.indexOf(step as SetupStep);
  const set = (patch: Partial<Profile>) => setDraft((p) => ({ ...p, ...patch }));
  const mark = (g: Guessable, ok = true) => setAnswered((s) => { const n = new Set(s); if (ok) n.add(g); else n.delete(g); return n; });

  /** The profile and onboarding answers as they'll be saved. */
  function finalise(p = profile, a = about, ans = answered): { profile: Profile; about: About } {
    const out = finalProfile(p, a, data.profile);
    const guessed = relevant(a, out).filter((g) => !ans.has(g));
    return { profile: out, about: { ...a, guessed: guessed.length ? guessed : undefined } };
  }

  function save(p = profile, a = about, ans = answered) {
    const f = finalise(p, a, ans);
    setProfile(f.profile, f.about);
    // Then the "already done" ticks: ticked steps become done, unticked ones that were done go back to
    // not started. In progress, not applicable and notes are left alone.
    if (ticks && !comingSoon(f.about)) {
      for (const x of alreadyList(f.profile, data.progress)) {
        if (ticks.has(x.id) && x.savedStatus !== "done") setTaskStatus(x.id, "done");
        else if (!ticks.has(x.id) && x.savedStatus === "done") setTaskStatus(x.id, "not_started");
      }
    }
    return f;
  }

  /** "Your journey is ready": saved here, not at "Start my journey", so leaving by any link keeps the answers. */
  function showPreview(p = profile, a = about, ans = answered) {
    save(p, a, ans);
    setStep("preview");
  }

  /** After an answer: in edit mode save and go back to Profile; otherwise go to the next question. */
  function advance(p = profile, a = about, ans = answered) {
    if (editOnly) {
      save(p, a, ans);
      toast({ message: t.saved });
      router.push("/profile");
      return;
    }
    const list = stepsFor(a, finalProfile(p, a, data.profile), data.progress);
    // A changed answer can remove steps: drop their ticks, so they don't come back ticked.
    const ids = new Set(alreadyList(finalProfile(p, a, data.profile), data.progress).map((x) => x.id));
    setTicks((cur) => (cur ? new Set([...cur].filter((id) => ids.has(id))) : cur));
    const i = list.indexOf(step as SetupStep);
    if (i >= 0 && i < list.length - 1) setStep(list[i + 1]);
    else showPreview(p, a, ans);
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
    // The preview counts the ticks of "What have you already done?" before they are saved.
    const progress = comingSoon(f.about) ? data.progress : withTicks(data.progress, alreadyList(f.profile, data.progress), ticks, new Date().toISOString());
    return { ...f, journey: buildJourney(f.profile, progress, today(), f.about) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, profile, about, answered, data.progress, ticks]);

  if (!show) return <div aria-busy="true" className="min-h-[60vh]" />;

  // ---------- Preview ----------
  if (step === "preview" && preview) {
    const { journey, about: a, profile: p } = preview;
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
        <RouteNote profile={p} about={a} />
        {needsCountry(p, a) && <BeforeLeaving />}
        {first.length === 0 && <p className="rounded-2xl bg-brand/10 px-4 py-3 text-sm font-medium">{t.preview.nothingLeft}</p>}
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
        {!comingSoon(a) && <EntitledCard profile={p} journey={journey} />}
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
    city: t.city.q, situation: t.situation.q, dates: t.dates.q, already: t.already.q,
    housing: t.edit.housing, bank: t.edit.bank, institution: t.edit.institution,
    arrival: coming ? t.edit.arrivalComing : t.edit.arrival, studyStart: t.edit.studyStart, expiry: t.edit.expiry, scholarship: t.edit.scholarship,
  }[current];
  /** Fields that need a Save (or Next) button: dates, text and the grouped questions. */
  const needsButton = !TAP_STEPS.includes(current);
  const housingField = (onPick: (v: Housing) => void, hideLabel = false) => (
    <div className="flex flex-col gap-2">
      {!hideLabel && <p className="text-sm font-medium">{t.situation.housing}</p>}
      <Options<Housing> label={t.situation.housing} value={answered.has("housing") ? profile.housing : undefined} options={(Object.keys(tc.h) as Housing[]).map((v) => ({ v, title: tc.h[v] }))} onPick={onPick} />
    </div>
  );
  const bankField = (onPick: (v: boolean) => void, hideLabel = false) => (
    <YesNo label={t.situation.bank} hideLabel={hideLabel} value={answered.has("bank") ? profile.hasBank : undefined} onPick={onPick} yes={t.situation.yes} no={t.situation.no} />
  );
  const arrivalField = (hideLabel = false) => (
    <div className="flex flex-col gap-2">
      <DateField label={coming ? t.dates.arrivalComing : t.dates.arrival} hideLabel={hideLabel} disabled={unsureArrival} value={profile.arrivalDate} onChange={(v) => { set({ arrivalDate: v || today() }); mark("arrival"); }} />
      <CheckRow label={t.dates.arrivalUnsure} checked={unsureArrival} onChange={(on) => {
        setUnsureArrival(on);
        mark("arrival", !on);
        if (on) set({ arrivalDate: about.studyStart ?? today() });
      }} />
    </div>
  );
  const studyStartField = (hideLabel = false) => (
    <DateField label={t.dates.studyStart} hideLabel={hideLabel} value={about.studyStart} onChange={(studyStart) => {
      setAbout((a) => ({ ...a, studyStart }));
      if (unsureArrival && studyStart) set({ arrivalDate: studyStart });
    }} />
  );
  const expiryField = (hideLabel = false) => (
    <DateField label={t.dates.expiry} hideLabel={hideLabel} hint={t.dates.expiryHint} value={profile.permitExpiry} onChange={(v) => set({ permitExpiry: v })} />
  );
  const institutionField = (hideLabel = false) => (
    <TextField label={t.dates.institution} hideLabel={hideLabel} placeholder={t.dates.institutionHint} value={about.institution} onChange={(v) => setAbout((a) => ({ ...a, institution: v }))} />
  );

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
            // "Ghanaian" is no longer offered (the country question does that job): people who chose it see "Another nationality".
            value={answered.has("nationality") ? (profile.nationality === "ghanaian" ? "other" : profile.nationality) : undefined}
            options={(["other", "algerian", "eu"] as Nationality[]).map((v) => ({ v, title: tc.nat[v], hint: v === "algerian" ? t.nationality.algerianHint : undefined }))}
            onPick={(v) => pick(() => {
              // Tapping "Another nationality" again keeps "ghanaian", so their saved journey doesn't change.
              const nationality = v === "other" && profile.nationality === "ghanaian" ? "ghanaian" : v;
              const p = { ...profile, nationality }; setDraft(p); return { p, ans: withAnswer("nationality") };
            })}
          />
        )}

        {current === "residence" && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{t.residence.hint}</p>
            <CountryPicker
              lang={lang}
              label={title}
              value={about.residenceCountry}
              copy={t.residence}
              onPick={(code) => pick(() => { const a: About = { ...about, residenceCountry: code }; setAbout(a); return { a }; })}
            />
            <Options<"unsure">
              label={t.notSure}
              options={[{ v: "unsure", title: t.notSure }]}
              onPick={() => pick(() => { const a: About = { ...about, residenceCountry: undefined }; setAbout(a); return { a }; })}
            />
          </div>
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
            {housingField((v) => { set({ housing: v }); mark("housing"); })}
            {bankField((v) => { set({ hasBank: v }); mark("bank"); })}
          </>
        )}

        {current === "dates" && (
          <div className="flex flex-col gap-5">
            {!settled(profile) && arrivalField()}
            {coming && studyStartField()}
            {!coming && profile.nationality !== "eu" && expiryField()}
            {asksScholarship(profile, about) && (
              <YesNo label={t.dates.scholarship} value={profile.crousScholarship} onPick={(v) => set({ crousScholarship: v })} yes={t.profile.yes} no={t.profile.no} />
            )}
            {institutionField()}
          </div>
        )}

        {current === "already" && (
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-muted-foreground">{t.already.hint}</p>
              {already.length > 1 && (
                <button type="button" onClick={() => tick(already.map((x) => x.id), ticked.size < already.length)} className="-mt-2 -mr-2 inline-flex min-h-11 shrink-0 items-center px-2 text-sm font-semibold text-brand">
                  {ticked.size < already.length ? t.already.tickAll : t.already.untickAll}
                </button>
              )}
            </div>
            <List>
              {already.map((x) => (
                <li key={x.id}>
                  {/* The CVEC is paid every year: name this year, so last year's payment isn't ticked. */}
                  <CheckRow large label={x.title[lang]} hint={x.id === "cvec" ? t.already.year(academicYear(today())) : undefined} checked={ticked.has(x.id)} onChange={(on) => tick([x.id], on)} />
                </li>
              ))}
            </List>
          </div>
        )}

        {/* One Profile row on its own. The title already asks the question, so the field labels are hidden. */}
        {current === "housing" && housingField((v) => pick(() => { const p = { ...profile, housing: v }; setDraft(p); return { p, ans: withAnswer("housing") }; }), true)}
        {current === "bank" && bankField((v) => pick(() => { const p = { ...profile, hasBank: v }; setDraft(p); return { p, ans: withAnswer("bank") }; }), true)}
        {current === "scholarship" && (
          <YesNo label={title} hideLabel value={profile.crousScholarship} yes={t.profile.yes} no={t.profile.no}
            onPick={(v) => pick(() => { const p = { ...profile, crousScholarship: v }; setDraft(p); return { p }; })} />
        )}
        {current === "arrival" && arrivalField(true)}
        {current === "studyStart" && studyStartField(true)}
        {current === "expiry" && expiryField(true)}
        {current === "institution" && institutionField(true)}
      </section>

      {needsButton && (
        <button type="button" onClick={() => advance()} className={cn(buttonVariants({ size: "lg" }), "h-12 rounded-2xl text-base font-semibold")}>
          {editOnly ? t.save : <>{t.next}<ArrowRightIcon data-icon="inline-end" /></>}
        </button>
      )}
      {current !== "where" && !editOnly && (
        <button type="button" onClick={() => showPreview()} className="self-center px-3 py-2 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          {t.skipRest}
        </button>
      )}
    </div>
  );
}
