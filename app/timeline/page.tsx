"use client";

import { useEffect, useMemo, useState } from "react";
import { buildTimeline, toICS, type Housing, type Profile } from "@/lib/timeline";

const today = new Date().toISOString().slice(0, 10);

const T = {
  en: {
    title: "My personal checklist",
    sub: "Fill in your situation. Everything stays in your browser.",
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
    ics: "Add to my calendar (.ics)",
    print: "Print",
  },
  fr: {
    title: "Ma checklist personnelle",
    sub: "Indiquez votre situation. Tout reste dans votre navigateur.",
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
    ics: "Ajouter à mon agenda (.ics)",
    print: "Imprimer",
  },
};

export default function TimelinePage() {
  const [lang, setLang] = useState<"en" | "fr">("en");
  const [profile, setProfile] = useState<Profile>({ arrivalDate: today, euCitizen: false, algerian: false, housing: "crous", crousScholarship: false });
  const [done, setDone] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("sc-timeline") ?? "null");
      if (saved?.profile) setProfile(saved.profile);
      if (saved?.done) setDone(saved.done);
      if (saved?.lang) setLang(saved.lang);
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem("sc-timeline", JSON.stringify({ profile, done, lang }));
  }, [profile, done, lang]);

  const tasks = useMemo(() => (profile.arrivalDate ? buildTimeline(profile) : []), [profile]);
  const t = T[lang];
  const set = (patch: Partial<Profile>) => setProfile((p) => ({ ...p, ...patch }));

  function downloadICS() {
    const blob = new Blob([toICS(tasks.filter((x) => !done[x.id]), lang)], { type: "text/calendar" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "survival-copilot-checklist.ics";
    a.click();
  }

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>{t.title}</h1>
        <select value={lang} onChange={(e) => setLang(e.target.value as "en" | "fr")} aria-label="Language">
          <option value="en">English</option>
          <option value="fr">Français</option>
        </select>
      </div>
      <p className="sub">{t.sub}</p>

      <div className="grid">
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

      <div className="row">
        <button className="primary" onClick={downloadICS}>{t.ics}</button>
        <button className="chip" onClick={() => window.print()}>{t.print}</button>
      </div>

      {tasks.map((task) => {
        const late = !done[task.id] && (task.hardDeadline ?? task.due) < today;
        return (
          <div key={task.id} className={`task${task.urgent ? " urgent" : ""}${done[task.id] ? " done" : ""}`}>
            <div className="date">
              {t.recommended} {task.due}
              {task.hardDeadline && <> · <span className="deadline">{t.deadline}: {task.hardDeadline}</span></>}
              {late && <> · <span className="deadline">⚠️ {t.overdue}</span></>}
            </div>
            <h3>
              <input type="checkbox" checked={!!done[task.id]} onChange={(e) => setDone((d) => ({ ...d, [task.id]: e.target.checked }))} aria-label="done" />
              {task.title[lang]}
            </h3>
            <div>{task.detail[lang]} <a href={task.link} target="_blank" rel="noopener noreferrer">↗</a></div>
          </div>
        );
      })}
    </>
  );
}
