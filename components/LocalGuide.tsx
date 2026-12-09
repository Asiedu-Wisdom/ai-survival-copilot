"use client";

import { CITIES, type CityId } from "@/lib/cities";

export function LocalGuide({ city, lang }: { city: CityId; lang: "en" | "fr" }) {
  const c = CITIES[city];
  const fr = lang === "fr";
  if (city === "other") {
    return (
      <details className="local-guide">
        <summary>📍 {fr ? "Guide local" : "Local guide"}</summary>
        <p>{fr ? "Choisissez votre ville en haut de la page pour voir les infos locales. Sinon, contactez la préfecture, le Crous et la CAF de votre département." : "Pick your city at the top of the page for local info. Otherwise, contact your département's préfecture, Crous and CAF."}</p>
      </details>
    );
  }
  return (
    <details className="local-guide" open>
      <summary>📍 {fr ? "Guide local" : "Local guide"}: {c.name}</summary>
      <ul>
        <li><strong>{fr ? "Préfecture" : "Préfecture"}:</strong> <a href={c.prefecture.url} target="_blank" rel="noopener noreferrer">{c.prefecture.name}</a></li>
        <li><strong>Crous:</strong> <a href={c.crous.url} target="_blank" rel="noopener noreferrer">{c.crous.name}</a></li>
        <li><strong>CAF:</strong> <a href="https://www.caf.fr" target="_blank" rel="noopener noreferrer">{c.caf}</a></li>
        <li><strong>{fr ? "Transports" : "Transport"}:</strong> <a href={c.transport.url} target="_blank" rel="noopener noreferrer">{c.transport.network}</a>. {c.transport.studentPass[lang]}</li>
        {c.tips.map((t, i) => <li key={i}>{t[lang]}</li>)}
      </ul>
      <p className="hint">{fr ? `Vérifié le ${c.lastChecked}. Les infos locales peuvent changer : vérifiez le site officiel.` : `Checked ${c.lastChecked}. Local details can change: check the official site.`}</p>
    </details>
  );
}
