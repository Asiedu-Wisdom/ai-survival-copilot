"use client";

import { useEffect, useMemo, useState } from "react";
import { buildTimeline, googleCalendarUrl, type Housing, type Profile, type Task } from "@/lib/timeline";
import { decodeState, encodeState } from "@/lib/share";

const today = new Date().toISOString().slice(0, 10);
const STORAGE_KEY = "sc-timeline-v2";

const T = {
  en: {
    title: "My personal checklist",
    sub: "Fill in your situation. Your checklist is saved on this device automatically.",
    arrival: "Arrival date in France",
    expiry: "Visa / permit end date (optional)",
    housing: "Housing right now",
    h: { crous: "CROUS residence", private: "Private rental / colocation", hosted: "Hosted by someone", none: "No housing yet" },
    eu: "I'm an EU/EEA/Swiss citizen",
    alg: "I'm Algerian",
    sch: "I have a CROUS scholarship",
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
    nonEu: "Non-EU",
    euShort: "EU/EEA",
    arrived: "Arrived",
    made: "Made with Survival Copilot on",
  },
  fr: {
    title: "Ma checklist personnelle",
    sub: "Indiquez votre situation. Votre checklist est enregistrée automatiquement sur cet appareil.",
    arrival: "Date d'arrivée en France",
    expiry: "Date de fin du visa / titre (optionnel)",
    housing: "Logement actuel",
    h: { crous: "Résidence CROUS", private: "Location privée / colocation", hosted: "Hébergé(e) chez quelqu'un", none: "Pas encore de logement" },
    eu: "Je suis citoyen(ne) UE/EEE/Suisse",
    alg: "Je suis algérien(ne)",
    sch: "J'ai une bourse CROUS",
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
    nonEu: "Hors UE",
    euShort: "UE/EEE",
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

export default function TimelinePage() {
  const [lang, setLang] = useState<"en" | "fr">("en");
  const [profile, setProfile] = useState<Profile>({ arrivalDate: today, euCitizen: false, algerian: false, housing: "crous", crousScholarship: false });
  const [done, setDone] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");

  // Restore: a shared link (#s=...) wins over what's stored on this device.
  useEffect(() => {
    const fromLink = decodeState(new URLSearchParams(window.location.hash.slice(1)).get("s"));
    const fromDevice = decodeState(localStorage.getItem(STORAGE_KEY));
    const s = fromLink ?? fromDevice;
    if (s) {
      setProfile(s.profile);
      setDone(s.done);
      setLang(s.lang);
    } else if (navigator.language?.startsWith("fr")) {
      setLang("fr");
    }
    setLoaded(true);
  }, []);

  const code = useMemo(() => encodeState({ profile, done, lang }), [profile, done, lang]);
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEY, code);
    history.replaceState(null, "", `#s=${code}`);
  }, [code, loaded]);

  const tasks = useMemo(() => (profile.arrivalDate ? buildTimeline(profile) : []), [profile]);
  const todo = tasks.filter((x) => !done.includes(x.id));
  const finished = tasks.filter((x) => done.includes(x.id));
  const t = T[lang];
  const set = (patch: Partial<Profile>) => setProfile((p) => ({ ...p, ...patch }));
  const toggle = (id: string, on: boolean) => setDone((d) => (on ? [...new Set([...d, id])] : d.filter((x) => x !== id)));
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

  const summary = [
    `${t.arrived} ${niceDate(profile.arrivalDate || today, lang)}`,
    profile.euCitizen ? t.euShort : t.nonEu,
    t.h[profile.housing],
  ].join(" · ");

  const renderTask = (task: Task) => {
    const isDone = done.includes(task.id);
    const late = !isDone && (task.hardDeadline ?? task.due) < today;
    return (
      <div key={task.id} className={`task${task.urgent ? " urgent" : ""}${isDone ? " done" : ""}`}>
        <label className="task-head">
          <input type="checkbox" checked={isDone} onChange={(e) => toggle(task.id, e.target.checked)} />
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
        <p className="task-detail">{task.detail[lang]}</p>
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
        <select className="no-print" value={lang} onChange={(e) => setLang(e.target.value as "en" | "fr")} aria-label="Language">
          <option value="en">English</option>
          <option value="fr">Français</option>
        </select>
      </div>
      <p className="print-only summary">{summary}</p>
      <p className="sub no-print">{t.sub} {loaded && <span className="saved">{t.saved}</span>}</p>

      <div className="grid no-print">
        <label>{t.arrival}<input type="date" value={profile.arrivalDate} onChange={(e) => set({ arrivalDate: e.target.value })} /></label>
        <label>{t.expiry}<input type="date" value={profile.permitExpiry ?? ""} onChange={(e) => set({ permitExpiry: e.target.value || undefined })} disabled={profile.euCitizen} /></label>
        <label>{t.housing}
          <select value={profile.housing} onChange={(e) => set({ housing: e.target.value as Housing })}>
            {(Object.keys(t.h) as Housing[]).map((k) => <option key={k} value={k}>{t.h[k]}</option>)}
          </select>
        </label>
        <div>
          <label className="check"><input type="checkbox" checked={profile.euCitizen} onChange={(e) => set({ euCitizen: e.target.checked })} />{t.eu}</label>
          <label className="check"><input type="checkbox" checked={profile.algerian} disabled={profile.euCitizen} onChange={(e) => set({ algerian: e.target.checked })} />{t.alg}</label>
          <label className="check"><input type="checkbox" checked={profile.crousScholarship} onChange={(e) => set({ crousScholarship: e.target.checked })} />{t.sch}</label>
        </div>
      </div>

      <div className="actions no-print">
        <a className="primary btn" href={calUrl()}>{t.calAll}</a>
        <button className="btn secondary" onClick={shareLink}>{t.share}</button>
        <button className="btn secondary" onClick={() => window.print()}>{t.pdf}</button>
      </div>
      <p className="hint no-print">{t.calHint}</p>
      {notice && <p className="notice no-print">{notice}</p>}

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
