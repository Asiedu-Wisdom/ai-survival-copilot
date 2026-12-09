"use client";

import { useEffect, useMemo, useState } from "react";
import {
  STATUS_LABELS, buildTimeline, googleCalendarUrl, isLocked,
  type Housing, type Nationality, type Profile, type Status, type Task,
} from "@/lib/timeline";
import { decodeState, encodeState } from "@/lib/share";
import { CITIES, CITY_IDS, type CityId } from "@/lib/cities";
import { getStoredCity, setStoredCity, useCity } from "@/lib/useCity";
import { LocalGuide } from "@/components/LocalGuide";

const today = new Date().toISOString().slice(0, 10);
const STORAGE_KEY = "sc-timeline-v2";
const DOCS_KEY = "sc-docs";

const T = {
  en: {
    title: "My personal checklist",
    setupTitle: "Let's build your checklist",
    setupSub: "4 quick questions. Your answers stay on this device.",
    step: "Step",
    next: "Next",
    back: "Back",
    build: "Build my checklist",
    edit: "✏️ Edit my situation",
    q1: "Where do you live, and what's your nationality?",
    city: "City",
    nationality: "Nationality",
    nat: { eu: "EU / EEA / Swiss", algerian: "Algerian", other: "Other non-EU" } as Record<Nationality, string>,
    q2: "Which visa or residence permit do you have?",
    q3: "Housing and bank",
    housing: "Housing right now",
    h: { crous: "CROUS residence", private: "Private rental / colocation", homestay: "Hosted / homestay", none: "No housing yet" } as Record<Housing, string>,
    bank: "Do you have a French bank account?",
    yes: "Yes",
    no: "No",
    q4: "Key dates",
    arrival: "Arrival date in France",
    arrivalRenewal: "Today's date (we plan from today)",
    expiry: "End date of your visa / permit",
    expiryHint: "Printed on your visa or card. Used for renewal deadlines.",
    sch: "I have a Crous scholarship",
    recommended: "Do by",
    deadline: "Legal deadline",
    overdue: "overdue",
    saved: "✓ Saved on this device",
    calAll: "📅 Add all to my calendar",
    calHint: "iPhone: tap “Add All”. Android/Google: use the Google link on each task.",
    share: "🔗 Save my checklist link",
    shareHint: "Open the link on any phone or computer to get your checklist back.",
    copied: "Link copied. Paste it in WhatsApp “Notes to self” or your notes app.",
    pdf: "🖨️ Save as PDF",
    google: "Google Calendar",
    ics: "Apple / Outlook",
    official: "Official site",
    todo: "To do",
    doneTitle: "Done",
    locked: "🔒 First complete:",
    docs: "Required documents",
    arrived: "Arrived",
    made: "Made with Survival Copilot on",
  },
  fr: {
    title: "Ma checklist personnelle",
    setupTitle: "Créons votre checklist",
    setupSub: "4 questions rapides. Vos réponses restent sur cet appareil.",
    step: "Étape",
    next: "Suivant",
    back: "Retour",
    build: "Créer ma checklist",
    edit: "✏️ Modifier ma situation",
    q1: "Où habitez-vous et quelle est votre nationalité ?",
    city: "Ville",
    nationality: "Nationalité",
    nat: { eu: "UE / EEE / Suisse", algerian: "Algérienne", other: "Autre (hors UE)" } as Record<Nationality, string>,
    q2: "Quel visa ou titre de séjour avez-vous ?",
    q3: "Logement et banque",
    housing: "Logement actuel",
    h: { crous: "Résidence CROUS", private: "Location privée / colocation", homestay: "Hébergé(e) chez quelqu'un", none: "Pas encore de logement" } as Record<Housing, string>,
    bank: "Avez-vous un compte bancaire français ?",
    yes: "Oui",
    no: "Non",
    q4: "Dates clés",
    arrival: "Date d'arrivée en France",
    arrivalRenewal: "Date du jour (on planifie à partir d'aujourd'hui)",
    expiry: "Date de fin de votre visa / titre",
    expiryHint: "Indiquée sur votre visa ou votre carte. Sert aux délais de renouvellement.",
    sch: "J'ai une bourse Crous",
    recommended: "À faire avant le",
    deadline: "Délai légal",
    overdue: "en retard",
    saved: "✓ Enregistré sur cet appareil",
    calAll: "📅 Tout ajouter à mon agenda",
    calHint: "iPhone : touchez « Tout ajouter ». Android/Google : utilisez le lien Google de chaque tâche.",
    share: "🔗 Enregistrer le lien de ma checklist",
    shareHint: "Ouvrez ce lien sur n'importe quel téléphone ou ordinateur pour retrouver votre checklist.",
    copied: "Lien copié. Collez-le dans WhatsApp « Notes perso » ou vos notes.",
    pdf: "🖨️ Enregistrer en PDF",
    google: "Google Agenda",
    ics: "Apple / Outlook",
    official: "Site officiel",
    todo: "À faire",
    doneTitle: "Fait",
    locked: "🔒 D'abord :",
    docs: "Documents nécessaires",
    arrived: "Arrivée le",
    made: "Créé avec Survival Copilot le",
  },
};

function niceDate(d: string, lang: "en" | "fr") {
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(d + "T00:00:00Z"));
}
function domain(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

const DEFAULT: Profile = {
  city: "lille", nationality: "other", status: "vls-ts-student", housing: "crous",
  hasBank: false, arrivalDate: today, crousScholarship: false,
};

function Choice<V extends string>({ value, options, onChange, name }: { value: V; options: [V, string][]; onChange: (v: V) => void; name: string }) {
  return (
    <div className="choices" role="radiogroup" aria-label={name}>
      {options.map(([v, label]) => (
        <button type="button" key={v} role="radio" aria-checked={value === v} className={`choice${value === v ? " on" : ""}`} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export default function TimelinePage() {
  const [lang, setLang] = useState<"en" | "fr">("en");
  const [profile, setProfile] = useState<Profile>(DEFAULT);
  const [done, setDone] = useState<string[]>([]);
  const [docs, setDocs] = useState<Record<string, boolean>>({});
  const [loaded, setLoaded] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [step, setStep] = useState(1);
  const [notice, setNotice] = useState("");
  const [headerCity] = useCity();

  // Restore: a shared link (#s=...) wins over what's stored on this device.
  useEffect(() => {
    const fromLink = decodeState(new URLSearchParams(window.location.hash.slice(1)).get("s"));
    const fromDevice = decodeState(localStorage.getItem(STORAGE_KEY));
    const s = fromLink ?? fromDevice;
    if (s) {
      setProfile(s.profile);
      setDone(s.done);
      setLang(s.lang);
      setOnboarded(true);
      setStoredCity(s.profile.city);
    } else {
      if (navigator.language?.startsWith("fr")) setLang("fr");
      const c = getStoredCity();
      if (c) setProfile((p) => ({ ...p, city: c }));
    }
    try { setDocs(JSON.parse(localStorage.getItem(DOCS_KEY) ?? "{}")); } catch {}
    setLoaded(true);
  }, []);

  // Keep the checklist city in sync with the city picked in the header.
  useEffect(() => {
    if (loaded) setProfile((p) => (p.city === headerCity ? p : { ...p, city: headerCity }));
  }, [headerCity, loaded]);

  const code = useMemo(() => encodeState({ profile, done, lang }), [profile, done, lang]);
  useEffect(() => {
    if (!loaded || !onboarded) return;
    localStorage.setItem(STORAGE_KEY, code);
    history.replaceState(null, "", `#s=${code}`);
  }, [code, loaded, onboarded]);
  useEffect(() => {
    if (loaded) localStorage.setItem(DOCS_KEY, JSON.stringify(docs));
  }, [docs, loaded]);

  const tasks = useMemo(() => buildTimeline(profile), [profile]);
  const doneSet = useMemo(() => new Set(done), [done]);
  const todo = tasks.filter((x) => !doneSet.has(x.id));
  const finished = tasks.filter((x) => doneSet.has(x.id));
  const byId = useMemo(() => new Map(tasks.map((x) => [x.id, x])), [tasks]);
  const t = T[lang];
  const set = (patch: Partial<Profile>) => setProfile((p) => ({ ...p, ...patch }));
  const eu = profile.nationality === "eu";
  const settled = !eu && (profile.status === "student-renewal" || profile.status === "aps");

  function toggle(id: string, on: boolean) {
    if (on) return setDone((d) => [...new Set([...d, id])]);
    // Un-checking a task also un-checks everything that depended on it.
    const drop = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const task of tasks) if (!drop.has(task.id) && task.dependencies.some((d) => drop.has(d))) { drop.add(task.id); grew = true; }
    }
    setDone((d) => d.filter((x) => !drop.has(x)));
  }

  const calUrl = (id?: string) => `/api/calendar?s=${code}${id ? `&id=${id}` : ""}`;

  async function shareLink() {
    const url = `${window.location.origin}/timeline#s=${code}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: t.title, text: t.shareHint, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNotice(t.copied);
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setNotice(url);
    }
  }

  function finishSetup() {
    if (settled && profile.arrivalDate !== today) set({ arrivalDate: today });
    setStoredCity(profile.city);
    setOnboarded(true);
    window.scrollTo({ top: 0 });
  }

  const langSelect = (
    <select className="no-print" value={lang} onChange={(e) => setLang(e.target.value as "en" | "fr")} aria-label="Language">
      <option value="en">English</option>
      <option value="fr">Français</option>
    </select>
  );

  // ---------------- Onboarding ----------------
  if (loaded && !onboarded) {
    const steps = eu ? [1, 3, 4] : [1, 2, 3, 4];
    const idx = steps.indexOf(step);
    const go = (d: number) => setStep(steps[Math.min(Math.max(idx + d, 0), steps.length - 1)]);
    return (
      <div className="wizard">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h1>{t.setupTitle}</h1>
          {langSelect}
        </div>
        <p className="sub">{t.setupSub}</p>
        <div className="progress"><div style={{ width: `${((idx + 1) / steps.length) * 100}%` }} /></div>
        <p className="hint">{t.step} {idx + 1}/{steps.length}</p>

        {step === 1 && (
          <fieldset>
            <legend>{t.q1}</legend>
            <label>{t.city}
              <select value={profile.city} onChange={(e) => set({ city: e.target.value as CityId })}>
                {CITY_IDS.map((id) => <option key={id} value={id}>{id === "other" ? (lang === "fr" ? "Autre ville" : "Other city") : CITIES[id].name}</option>)}
              </select>
            </label>
            <span className="field-label">{t.nationality}</span>
            <Choice name={t.nationality} value={profile.nationality} onChange={(v) => set({ nationality: v })}
              options={(["other", "algerian", "eu"] as Nationality[]).map((n) => [n, t.nat[n]])} />
          </fieldset>
        )}

        {step === 2 && (
          <fieldset>
            <legend>{t.q2}</legend>
            <Choice name={t.q2} value={profile.status} onChange={(v) => set({ status: v })}
              options={(Object.keys(STATUS_LABELS) as Status[]).map((s) => [s, STATUS_LABELS[s][lang]])} />
          </fieldset>
        )}

        {step === 3 && (
          <fieldset>
            <legend>{t.q3}</legend>
            <span className="field-label">{t.housing}</span>
            <Choice name={t.housing} value={profile.housing} onChange={(v) => set({ housing: v })}
              options={(Object.keys(t.h) as Housing[]).map((h) => [h, t.h[h]])} />
            <span className="field-label">{t.bank}</span>
            <Choice name={t.bank} value={profile.hasBank ? "yes" : "no"} onChange={(v) => set({ hasBank: v === "yes" })}
              options={[["yes", t.yes], ["no", t.no]]} />
          </fieldset>
        )}

        {step === 4 && (
          <fieldset>
            <legend>{t.q4}</legend>
            {!settled && (
              <label>{t.arrival}<input type="date" value={profile.arrivalDate} onChange={(e) => set({ arrivalDate: e.target.value || today })} /></label>
            )}
            {!eu && (
              <label>{t.expiry}
                <input type="date" value={profile.permitExpiry ?? ""} onChange={(e) => set({ permitExpiry: e.target.value || undefined })} />
                <small className="hint">{t.expiryHint}</small>
              </label>
            )}
            {(eu || profile.status === "vls-ts-student" || profile.status === "student-renewal") && (
              <label className="check"><input type="checkbox" checked={profile.crousScholarship} onChange={(e) => set({ crousScholarship: e.target.checked })} />{t.sch}</label>
            )}
          </fieldset>
        )}

        <div className="actions">
          {idx > 0 && <button className="btn secondary" onClick={() => go(-1)}>{t.back}</button>}
          {idx < steps.length - 1
            ? <button className="btn primary" onClick={() => go(1)}>{t.next}</button>
            : <button className="btn primary" onClick={finishSetup}>{t.build}</button>}
        </div>
      </div>
    );
  }

  // ---------------- Checklist ----------------
  const summary = [
    settled ? STATUS_LABELS[profile.status][lang] : `${t.arrived} ${niceDate(profile.arrivalDate || today, lang)}`,
    t.nat[profile.nationality],
    CITIES[profile.city].name,
    t.h[profile.housing],
  ].join(" · ");

  const renderTask = (task: Task) => {
    const isDone = doneSet.has(task.id);
    const locked = !isDone && isLocked(task, doneSet);
    const late = !isDone && (task.hardDeadline ?? task.due) < today;
    const docDone = task.documents.filter((d) => docs[`${task.id}:${d.id}`]).length;
    return (
      <div key={task.id} className={`task${task.urgent ? " urgent" : ""}${isDone ? " done" : ""}${locked ? " locked" : ""}`}>
        <label className="task-head">
          <input type="checkbox" checked={isDone} disabled={locked} onChange={(e) => toggle(task.id, e.target.checked)} />
          <span className="box" aria-hidden />
          <span>
            <span className="date">
              {t.recommended} {niceDate(task.due, lang)}
              {task.hardDeadline && <> · <span className="deadline">{t.deadline}: {niceDate(task.hardDeadline, lang)}</span></>}
              {late && <> · <span className="deadline">⚠️ {t.overdue}</span></>}
            </span>
            <strong className="task-title">{task.title[lang]}</strong>
          </span>
        </label>
        {locked && (
          <p className="locked-note">{t.locked} {task.dependencies.filter((d) => !doneSet.has(d)).map((d) => byId.get(d)?.title[lang]).join(", ")}</p>
        )}
        <p className="task-detail">{task.detail[lang]}</p>
        {task.documents.length > 0 && (
          <details className="docs">
            <summary>📄 {t.docs} ({docDone}/{task.documents.length})</summary>
            <ul>
              {task.documents.map((d) => {
                const key = `${task.id}:${d.id}`;
                return (
                  <li key={key}>
                    <label className="check">
                      <input type="checkbox" checked={!!docs[key]} onChange={(e) => setDocs((s) => ({ ...s, [key]: e.target.checked }))} />
                      <span className="box" aria-hidden />
                      {d.label[lang]}
                    </label>
                  </li>
                );
              })}
            </ul>
          </details>
        )}
        <div className="task-links">
          <a className="src" href={task.link} target="_blank" rel="noopener noreferrer">{t.official}: {domain(task.link)}</a>
          {!isDone && (
            <span className="no-print">
              <a href={googleCalendarUrl(task, lang)} target="_blank" rel="noopener noreferrer">+ {t.google}</a>
              <a href={calUrl(task.id)}>+ {t.ics}</a>
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="checklist">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>{t.title}</h1>
        {langSelect}
      </div>
      <p className="summary">{summary}</p>
      <p className="sub no-print">
        {loaded && <span className="saved">{t.saved}</span>}{" "}
        <button className="linkish" onClick={() => { setStep(1); setOnboarded(false); }}>{t.edit}</button>
      </p>

      <div className="actions no-print">
        <a className="primary btn" href={calUrl()}>{t.calAll}</a>
        <button className="btn secondary" onClick={shareLink}>{t.share}</button>
        <button className="btn secondary" onClick={() => window.print()}>{t.pdf}</button>
      </div>
      <p className="hint no-print">{t.calHint}</p>
      {notice && <p className="notice no-print">{notice}</p>}

      <div className="no-print"><LocalGuide city={profile.city} lang={lang} /></div>

      <h2>{t.todo} ({todo.length})</h2>
      {todo.map(renderTask)}

      {finished.length > 0 && (
        <>
          <h2>{t.doneTitle} ({finished.length})</h2>
          {finished.map(renderTask)}
        </>
      )}

      <p className="print-only made">{t.made} {niceDate(today, lang)}</p>
    </div>
  );
}
