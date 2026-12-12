"use client";

import { useEffect, useRef, useState } from "react";
import { ScaleIcon, ShieldAlertIcon, ShieldCheckIcon, ShieldQuestionIcon, Trash2Icon, type LucideIcon } from "lucide-react";
import { ToolHeading } from "@/components/ToolHeading";
import { useCity } from "@/lib/useCity";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import type { KeywordHit, Risk, ScamResult } from "@/lib/scam";
import { loadSaved, SAVED_DAYS, SAVED_KEYS, storeSaved } from "@/lib/saved";

const SAVE_KEY = SAVED_KEYS.scam;
type Saved = { text: string; result: Response | null; lang: "en" | "fr" };

type Response = ScamResult & { keywordHits: KeywordHit[]; ai: boolean; error?: string };

const RISK_TEXT: Record<Risk, { en: string; fr: string }> = {
  high: { en: "High risk", fr: "Risque élevé" },
  medium: { en: "Caution", fr: "Prudence" },
  low: { en: "No warning signs found", fr: "Aucun signal d'alerte trouvé" },
};
// red = destructive (high), amber = caution (medium), green = safe (low)
const RISK_STYLE: Record<Risk, { icon: LucideIcon; card: string; tone: string }> = {
  high: { icon: ShieldAlertIcon, card: "border-l-destructive bg-destructive/5", tone: "text-destructive" },
  medium: { icon: ShieldQuestionIcon, card: "border-l-amber-500 bg-amber-50 dark:bg-amber-500/10", tone: "text-amber-700 dark:text-amber-300" },
  low: { icon: ShieldCheckIcon, card: "border-l-green-600 bg-green-50 dark:bg-green-500/10", tone: "text-green-700 dark:text-green-300" },
};

const EXAMPLE =
  "Hello, my flat in Lille is available, 25m2 furnished, 280€ all included. I am currently working in London so I cannot show it, but after you pay the first month and deposit by Western Union I will send the keys by DHL. Many students want it, please answer quickly.";

export default function ScamPage() {
  const [city] = useCity();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Response | null>(null);
  // The page follows the app language; the AI writes its verdict in the language of the pasted message.
  const [lang] = useLang();
  const verdictRef = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const [restored, setRestored] = useState(false);
  const jumpToVerdict = useRef(false);

  // Bring back this device's last check (kept SAVED_DAYS days).
  useEffect(() => {
    const saved = loadSaved<Saved>(SAVE_KEY);
    if (saved && typeof saved.text === "string") {
      setText(saved.text);
      if (saved.result && !saved.result.error && Array.isArray(saved.result.red_flags)) setResult(saved.result);
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored || busy) return;
    storeSaved<Saved>(SAVE_KEY, text || result ? { text, result: result?.error ? null : result, lang } : null);
  }, [text, result, lang, restored, busy]);

  // Bring a fresh verdict (or error) into view and move focus to it; a restored one stays put.
  useEffect(() => {
    const el = verdictRef.current;
    if (!result || !el || !jumpToVerdict.current) return;
    jumpToVerdict.current = false;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
  }, [result]);

  async function check() {
    if (busy || text.trim().length < 15) return;
    setBusy(true);
    setResult(null);
    jumpToVerdict.current = true;
    try {
      const res = await fetch("/api/scam", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, city }) });
      const data = await res.json();
      setResult(res.ok ? data : { risk: "low", summary: "", red_flags: [], next_steps: [], keywordHits: [], ai: false, error: data.error });
    } catch {
      setResult({ risk: "low", summary: "", red_flags: [], next_steps: [], keywordHits: [], ai: false, error: lang === "fr" ? "Erreur réseau, réessayez." : "Network error, please retry." });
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
      <ToolHeading
        tool={fr ? "Arnaques" : "Scam Checker"}
        icon={ShieldAlertIcon}
        title={fr ? "Vérificateur d'arnaque" : "Scam Checker"}
        sub={
          <p>
            {fr
              ? "Collez le message d'un propriétaire ou une annonce de logement. Nous cherchons les signes d'arnaque classiques : argent demandé avant la visite, Western Union ou cartes cadeaux, propriétaire « à l'étranger », prix trop beau pour être vrai, pression. Retirez vos données personnelles avant de coller."
              : "Paste a message from a landlord or a housing listing. We look for the classic scam signs: money before a visit, Western Union or gift cards, a landlord \"abroad\", a price too good to be true, pressure. Remove your personal details before pasting."}
          </p>
        }
      />

      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={fr ? "Collez le message ou l'annonce ici…" : "Paste the message or listing here…"}
        maxLength={6000}
        rows={8}
        readOnly={busy}
        aria-busy={busy}
        className={cn("min-h-40 text-base md:text-sm", busy && "shimmer-border")}
      />
      <div className="flex flex-wrap gap-2">
        <Button size="lg" className="h-11 flex-1 sm:flex-none" onClick={check} disabled={busy || text.trim().length < 15}>
          {busy ? (fr ? "Analyse…" : "Checking…") : fr ? "Vérifier ce message" : "Check this message"}
        </Button>
        {!text && <Button variant="outline" size="lg" className="h-11" onClick={() => setText(EXAMPLE)}>{fr ? "Essayer un exemple" : "Try an example"}</Button>}
        {(text || result) && !busy && (
          <Button variant="ghost" size="lg" className="h-11" onClick={() => { setText(""); setResult(null); }}>
            <Trash2Icon data-icon="inline-start" /> {fr ? "Effacer" : "Clear"}
          </Button>
        )}
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">
        {fr
          ? `Votre dernière vérification reste sur cet appareil ${SAVED_DAYS} jours.`
          : `Your last check stays on this device for ${SAVED_DAYS} days.`}
      </p>

      <div aria-live="polite" className="flex flex-col gap-4">
      {result?.error && (
        <p ref={verdictRef} tabIndex={-1} className="scroll-mt-24 rounded-2xl border border-border bg-muted px-4 py-3 text-sm outline-none">{result.error}</p>
      )}

      {result && !result.error && (() => {
        const st = RISK_STYLE[result.risk];
        const Icon = st.icon;
        return (
        <Card className={cn("rounded-2xl border border-border border-l-8 ring-0", st.card)}>
          <CardHeader>
            <div className="flex items-start gap-4">
              <Icon aria-hidden className={cn("size-10 shrink-0", st.tone)} />
              <div className="flex flex-col gap-1">
                <CardTitle>
                  <h2 ref={verdictRef} tabIndex={-1} className={cn("scroll-mt-24 font-display text-3xl leading-none tracking-tight uppercase outline-none sm:text-4xl", st.tone)}>
                    {RISK_TEXT[result.risk][lang]}
                  </h2>
                </CardTitle>
                <CardDescription className="text-base text-foreground">{reason}</CardDescription>
              </div>
            </div>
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
                <a className="py-3.5 underline" href="https://www.internet-signalement.gouv.fr" target="_blank" rel="noopener noreferrer">internet-signalement.gouv.fr</a>
                {fr ? " et appelez votre banque tout de suite." : " and call your bank right away."}
              </li>
            </ul>
            <p className="flex gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
              <ScaleIcon aria-hidden className="size-4 shrink-0" />
              {fr
                ? "Outil d'aide, pas une garantie : un risque faible ne prouve pas qu'une annonce est honnête, et un risque élevé n'est pas une accusation. Vérifiez toujours en personne."
                : "A helper, not a guarantee: low risk doesn't prove a listing is honest, and high risk isn't an accusation. Always check in person."}
            </p>
          </CardContent>
        </Card>
        );
      })()}
      </div>
    </div>
  );
}
