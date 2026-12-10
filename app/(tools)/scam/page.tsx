"use client";

import { useState } from "react";
import { useCity } from "@/lib/useCity";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { KeywordHit, Risk, ScamResult } from "@/lib/scam";

type Response = ScamResult & { keywordHits: KeywordHit[]; ai: boolean; error?: string };

const RISK_TEXT: Record<Risk, { en: string; fr: string; icon: string }> = {
  high: { en: "High risk", fr: "Risque élevé", icon: "🚨" },
  medium: { en: "Caution", fr: "Prudence", icon: "⚠️" },
  low: { en: "Looks safe", fr: "Semble sûr", icon: "✅" },
};
// red = destructive (high), yellow = caution (medium), green = safe (low)
const RISK_BADGE: Record<Risk, "destructive" | "outline"> = { high: "destructive", medium: "outline", low: "outline" };
const RISK_EXTRA: Record<Risk, string> = {
  high: "",
  medium: "border-transparent bg-yellow-100 text-yellow-900 dark:bg-yellow-500/20 dark:text-yellow-200",
  low: "border-transparent bg-green-100 text-green-900 dark:bg-green-500/20 dark:text-green-200",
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
  const reason = result
    ? result.summary || result.red_flags[0]?.why || result.keywordHits[0]?.label[lang] || (fr ? "Aucun signal d'alerte évident trouvé." : "No obvious red flag found.")
    : "";
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">🛡️ Scam Checker <span className="text-base font-normal text-muted-foreground">/ Vérificateur d&apos;arnaque</span></h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Paste a message from a landlord or a housing listing. We look for the classic scam signs: money before a visit, Western Union or gift cards, a landlord &quot;abroad&quot;, a price too good to be true, pressure.
          <br />
          Collez le message d&apos;un propriétaire ou une annonce. Retirez vos données personnelles avant de coller.
        </p>
      </div>

      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste the message or listing here… / Collez le message ou l'annonce ici…"
        maxLength={6000}
        rows={8}
        readOnly={busy}
        aria-busy={busy}
        className={cn("min-h-40 text-base md:text-sm", busy && "shimmer-border")}
      />
      <div className="flex flex-wrap gap-2">
        <Button size="lg" className="h-11 flex-1 sm:flex-none" onClick={check} disabled={busy || text.trim().length < 15}>
          {busy ? "Checking… / Analyse…" : "Check this message / Vérifier"}
        </Button>
        {!text && <Button variant="outline" size="lg" className="h-11" onClick={() => setText(EXAMPLE)}>Try an example / Exemple</Button>}
      </div>

      {result?.error && <p className="rounded-lg border border-border bg-muted px-3 py-2 text-sm">{result.error}</p>}

      {result && !result.error && (
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              <Badge variant={RISK_BADGE[result.risk]} className={cn("h-7 px-3 text-sm", RISK_EXTRA[result.risk])}>
                {RISK_TEXT[result.risk].icon} {RISK_TEXT[result.risk][lang]}
              </Badge>
            </CardTitle>
            <CardDescription className="text-foreground">{reason}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-sm">
            {(result.red_flags.length > 0 || (!result.ai && result.keywordHits.length > 0)) && (
              <div>
                <h3 className="mb-1 font-medium">{fr ? "Pourquoi c'est suspect" : "Why it's suspicious"}</h3>
                <ul className="flex list-disc flex-col gap-2 pl-5">
                  {result.red_flags.map((f, i) => (
                    <li key={i}>
                      <span className="font-medium">{f.flag}</span>
                      {f.evidence && <> — <q className="text-muted-foreground">{f.evidence}</q></>}
                      <div className="text-muted-foreground">{f.why}</div>
                    </li>
                  ))}
                  {!result.ai &&
                    result.keywordHits.map((h) => (
                      <li key={h.id}>
                        <span className="font-medium">{h.label[lang]}</span> — <q className="text-muted-foreground">{h.match}</q>
                      </li>
                    ))}
                </ul>
              </div>
            )}

            {result.next_steps.length > 0 && (
              <div>
                <h3 className="mb-1 font-medium">{fr ? "Que faire" : "What to do"}</h3>
                <ul className="flex list-disc flex-col gap-1 pl-5">{result.next_steps.map((st, i) => <li key={i}>{st}</li>)}</ul>
              </div>
            )}

            {!result.ai && (
              <p className="text-xs text-muted-foreground">
                {fr
                  ? "Analyse IA indisponible : ce résultat vient seulement d'une recherche de mots-clés."
                  : "AI review unavailable: this result comes from a keyword scan only."}
              </p>
            )}

            <ul className="flex list-disc flex-col gap-1 pl-5 text-xs text-muted-foreground">
              <li>{fr ? "Ne payez jamais avant d'avoir visité et signé un bail." : "Never pay before visiting and signing a lease."}</li>
              <li>
                {fr ? "Arnaqué(e) ? Signalez sur " : "Scammed? Report it on "}
                <a className="underline" href="https://www.internet-signalement.gouv.fr" target="_blank" rel="noopener noreferrer">internet-signalement.gouv.fr</a>
                {fr ? " et appelez votre banque tout de suite." : " and call your bank right away."}
              </li>
            </ul>
            <p className="border-t border-border pt-3 text-xs text-muted-foreground">
              {fr
                ? "⚖️ Outil d'aide, pas une garantie : un risque faible ne prouve pas qu'une annonce est honnête, et un risque élevé n'est pas une accusation. Vérifiez toujours en personne."
                : "⚖️ A helper, not a guarantee: low risk doesn't prove a listing is honest, and high risk isn't an accusation. Always check in person."}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
