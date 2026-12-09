"use client";

import { useState } from "react";
import { useCity } from "@/lib/useCity";
import type { KeywordHit, Risk, ScamResult } from "@/lib/scam";

type Response = ScamResult & { keywordHits: KeywordHit[]; ai: boolean; error?: string };

const RISK_TEXT: Record<Risk, { en: string; fr: string; icon: string }> = {
  high: { en: "High risk", fr: "Risque élevé", icon: "🚨" },
  medium: { en: "Medium risk", fr: "Risque moyen", icon: "⚠️" },
  low: { en: "Low risk", fr: "Risque faible", icon: "✅" },
};

const EXAMPLE =
  "Hello, my flat in Lille is available, 25m2 furnished, 280€ all included. I am currently working in London so I cannot show it, but after you pay the first month and deposit by Western Union I will send the keys by DHL. Many students want it, please answer quickly.";

export default function ScamPage() {
  const [city] = useCity();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Response | null>(null);
  const [lang, setLang] = useState<"en" | "fr">("en");

  async function check() {
    if (busy || text.trim().length < 15) return;
    setBusy(true);
    setResult(null);
    setLang(/[àâçéèêëîïôûùüœ]|\b(le|la|les|vous|bonjour|loyer)\b/i.test(text) ? "fr" : "en");
    try {
      const res = await fetch("/api/scam", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, city }) });
      const data = await res.json();
      setResult(res.ok ? data : { risk: "low", summary: "", red_flags: [], next_steps: [], keywordHits: [], ai: false, error: data.error });
    } catch {
      setResult({ risk: "low", summary: "", red_flags: [], next_steps: [], keywordHits: [], ai: false, error: "Network error, please retry." });
    } finally {
      setBusy(false);
    }
  }

  const fr = lang === "fr";
  return (
    <>
      <h1>🛡️ Scam Checker <span className="sub-inline">/ Vérificateur d&apos;arnaque</span></h1>
      <p className="sub">
        Paste a message from a landlord or a housing listing. We look for the classic scam signs: money before a visit, Western Union or gift cards, a landlord &quot;abroad&quot;, a price too good to be true, pressure.
        <br />
        Collez le message d&apos;un propriétaire ou une annonce. Retirez vos données personnelles avant de coller.
      </p>

      <textarea
        className="scam-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste the message or listing here… / Collez le message ou l'annonce ici…"
        maxLength={6000}
        rows={8}
      />
      <div className="actions">
        <button className="btn primary" onClick={check} disabled={busy || text.trim().length < 15}>
          {busy ? "Checking… / Analyse…" : "Check this message / Vérifier"}
        </button>
        {!text && <button className="btn secondary" onClick={() => setText(EXAMPLE)}>Try an example / Exemple</button>}
      </div>

      {busy && (
        <div className="searching"><span className="spinner" aria-hidden /> Looking for red flags… / Recherche des signaux d&apos;alerte…</div>
      )}

      {result?.error && <p className="notice">{result.error}</p>}

      {result && !result.error && (
        <div className={`scam-result risk-${result.risk}`}>
          <div className="risk-head">
            <span className="risk-icon">{RISK_TEXT[result.risk].icon}</span>
            <div>
              <div className="risk-label">{RISK_TEXT[result.risk][lang]}</div>
              {result.summary && <div>{result.summary}</div>}
            </div>
          </div>

          {(result.red_flags.length > 0 || result.keywordHits.length > 0) && (
            <>
              <h3>{fr ? "Pourquoi c'est suspect" : "Why it's suspicious"}</h3>
              <ul className="flags">
                {result.red_flags.map((f, i) => (
                  <li key={i}>
                    <strong>{f.flag}</strong>
                    {f.evidence && <> — <q>{f.evidence}</q></>}
                    <div>{f.why}</div>
                  </li>
                ))}
                {!result.ai &&
                  result.keywordHits.map((h) => (
                    <li key={h.id}>
                      <strong>{h.label[lang]}</strong> — <q>{h.match}</q>
                    </li>
                  ))}
              </ul>
            </>
          )}

          {result.next_steps.length > 0 && (
            <>
              <h3>{fr ? "Que faire" : "What to do"}</h3>
              <ul>{result.next_steps.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </>
          )}

          {!result.ai && (
            <p className="hint">
              {fr
                ? "Analyse IA indisponible : ce résultat vient seulement d'une recherche de mots-clés."
                : "AI review unavailable: this result comes from a keyword scan only."}
            </p>
          )}

          <ul className="hint">
            <li>{fr ? "Ne payez jamais avant d'avoir visité et signé un bail." : "Never pay before visiting and signing a lease."}</li>
            <li>
              {fr ? "Arnaqué(e) ? Signalez sur " : "Scammed? Report it on "}
              <a href="https://www.internet-signalement.gouv.fr" target="_blank" rel="noopener noreferrer">internet-signalement.gouv.fr</a>
              {fr ? " et appelez votre banque tout de suite." : " and call your bank right away."}
            </li>
          </ul>
          <p className="disclaimer">
            {fr
              ? "⚖️ Outil d'aide, pas une garantie : un risque faible ne prouve pas qu'une annonce est honnête, et un risque élevé n'est pas une accusation. Vérifiez toujours en personne."
              : "⚖️ A helper, not a guarantee: low risk doesn't prove a listing is honest, and high risk isn't an accusation. Always check in person."}
          </p>
        </div>
      )}
    </>
  );
}
