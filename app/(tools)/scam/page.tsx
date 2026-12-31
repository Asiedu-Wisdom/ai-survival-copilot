"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon, ImageIcon, PlusIcon, ScaleIcon, ShieldAlertIcon, ShieldCheckIcon, ShieldQuestionIcon, Trash2Icon, XIcon, type LucideIcon } from "lucide-react";
import { ToolHeading } from "@/components/ToolHeading";
import { useCity } from "@/lib/useCity";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { MAX_IMAGES, isLinkOnly, restoredResult, type KeywordHit, type Risk, type ScamNotice, type ScamResult } from "@/lib/scam";
import { IMAGE_TYPES, ScreenshotError, prepareScreenshot } from "@/lib/screenshot";
import { loadSaved, SAVED_DAYS, SAVED_KEYS, storeSaved } from "@/lib/saved";

const SAVE_KEY = SAVED_KEYS.scam;
// The device keeps the result and the masked transcript, never a screenshot.
type Saved = { text: string; result: Response | null; lang: "en" | "fr" };

type Response = ScamResult & { keywordHits: KeywordHit[]; ai: boolean; error?: string; notice?: ScamNotice; screenshotUnread?: boolean };
type Shot = { id: number; url: string; base64: string };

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

// Shown in place of a risk card: nothing was judged, so never "no warning signs found".
const NOTICE_TEXT: Record<ScamNotice, { en: string; fr: string }> = {
  unread: {
    en: "We couldn't check your screenshot right now. Paste the text instead, or try again later.",
    fr: "Nous n'avons pas pu vérifier votre capture pour le moment. Collez le texte à la place, ou réessayez plus tard.",
  },
  unreadable: {
    en: "We couldn't read this screenshot. Try a sharper one, or paste the text.",
    fr: "Nous n'avons pas pu lire cette capture. Essayez-en une plus nette, ou collez le texte.",
  },
  not_housing: {
    en: "This doesn't look like a housing listing or a landlord's message.",
    fr: "Cela ne ressemble pas à une annonce de logement ni au message d'un propriétaire.",
  },
  link: {
    en: "We can't open links. Take a screenshot of the listing and add it here.",
    fr: "Nous ne pouvons pas ouvrir les liens. Faites une capture d'écran de l'annonce et ajoutez-la ici.",
  },
};

const EXAMPLE =
  "Hello, my flat in Lille is available, 25m2 furnished, 280€ all included. I am currently working in London so I cannot show it, but after you pay the first month and deposit by Western Union I will send the keys by DHL. Many students want it, please answer quickly.";

const emptyResult = (extra: Partial<Response>): Response => ({ risk: "low", summary: "", red_flags: [], next_steps: [], keywordHits: [], ai: false, ...extra });

export default function ScamPage() {
  const [city] = useCity();
  const [text, setText] = useState("");
  const [shots, setShots] = useState<Shot[]>([]);
  const [preparing, setPreparing] = useState(false);
  // A problem with a file is shown; "added" / "removed" is only read out to screen readers.
  const [shotMessage, setShotMessage] = useState<{ text: string; shown: boolean }>({ text: "", shown: false });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Response | null>(null);
  // The page and the AI's verdict follow the app language; quotes stay in the message's language.
  const [lang] = useLang();
  const verdictRef = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const [restored, setRestored] = useState(false);
  const [mac, setMac] = useState(false);
  const [dragging, setDragging] = useState(false);
  const jumpToVerdict = useRef(false);
  const nextId = useRef(1);
  const shotsRef = useRef<Shot[]>([]);
  shotsRef.current = shots;

  const fr = lang === "fr";

  // Bring back this device's last check (kept SAVED_DAYS days). Older saves still load.
  useEffect(() => {
    const saved = loadSaved<Saved>(SAVE_KEY);
    if (saved && typeof saved.text === "string") {
      setText(saved.text);
      const r = restoredResult<Response>(saved.result);
      if (r) setResult({ ...r, keywordHits: Array.isArray(r.keywordHits) ? r.keywordHits : [] });
    }
    setRestored(true);
    setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
  }, []);

  useEffect(() => {
    if (!restored || busy) return;
    const keep = result && !result.error && !result.notice ? result : null;
    storeSaved<Saved>(SAVE_KEY, text || keep ? { text, result: keep, lang } : null);
  }, [text, result, lang, restored, busy]);

  // Free the thumbnails when leaving the page.
  useEffect(() => () => shotsRef.current.forEach((s) => URL.revokeObjectURL(s.url)), []);

  // Bring a fresh verdict (or message) into view and move focus to it; a restored one stays put.
  useEffect(() => {
    const el = verdictRef.current;
    if (!result || !el || !jumpToVerdict.current) return;
    jumpToVerdict.current = false;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
  }, [result]);

  async function addFiles(files: File[]) {
    const images = files.filter((f) => !f.type || f.type.startsWith("image/"));
    if (!images.length || busy) return;
    const room = MAX_IMAGES - shotsRef.current.length;
    if (room <= 0) {
      setShotMessage({ text: fr ? "Vous avez déjà 3 captures. Retirez-en une pour en ajouter une autre." : "You already have 3 screenshots. Remove one to add another.", shown: true });
      return;
    }
    setPreparing(true);
    setResult(null);
    const problems: string[] = [];
    const added: Shot[] = [];
    for (const file of images.slice(0, room)) {
      try {
        if (file.type && !IMAGE_TYPES.includes(file.type)) throw new ScreenshotError("unreadable");
        const p = await prepareScreenshot(file);
        added.push({ id: nextId.current++, url: p.url, base64: p.base64 });
      } catch (e) {
        const long = e instanceof ScreenshotError && e.kind === "too-long";
        const name = file.name || (fr ? "cette image" : "this image");
        problems.push(
          long
            ? fr
              ? `« ${name} » est trop longue pour être lue. Faites plusieurs captures séparées à la place.`
              : `"${name}" is too long to read. Take separate screenshots instead.`
            : fr
              ? `Nous n'avons pas pu ouvrir « ${name} ». Essayez une capture PNG ou JPEG.`
              : `We couldn't open "${name}". Try a PNG or JPEG screenshot.`,
        );
      }
    }
    if (images.length > room) problems.push(fr ? "3 captures au maximum : les autres n'ont pas été ajoutées." : "Up to 3 screenshots: the others weren't added.");
    setShots((s) => [...s, ...added]);
    const total = shotsRef.current.length + added.length;
    setShotMessage(problems.length ? { text: problems.join(" "), shown: true } : { text: fr ? `Capture ajoutée (${total} sur 3).` : `Screenshot added (${total} of 3).`, shown: false });
    setPreparing(false);
  }

  function removeShot(id: number) {
    setShots((s) => {
      const gone = s.find((x) => x.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return s.filter((x) => x.id !== id);
    });
    setResult(null);
    setShotMessage({ text: fr ? "Capture retirée." : "Screenshot removed.", shown: false });
    // Focus moves to the add button, which stays on screen.
    requestAnimationFrame(() => addRef.current?.focus());
  }

  // Ctrl/Cmd+V anywhere on the page adds a copied image. Text (even with an image) pastes as usual.
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const data = e.clipboardData;
      if (!data || data.types.includes("text/plain")) return;
      const files = [...data.files].filter((f) => f.type.startsWith("image/"));
      if (!files.length) return;
      e.preventDefault();
      void addFiles(files);
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  function clearAll() {
    shots.forEach((s) => URL.revokeObjectURL(s.url));
    setShots([]);
    setText("");
    setResult(null);
    setShotMessage({ text: "", shown: false });
  }

  const canCheck = shots.length > 0 || text.trim().length >= 15;

  async function check() {
    if (busy || preparing || !canCheck) return;
    jumpToVerdict.current = true;
    // A link alone: nothing we can read, so no AI call and no verdict.
    if (!shots.length && isLinkOnly(text)) {
      setResult(emptyResult({ notice: "link" }));
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/scam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, city, lang, images: shots.length ? shots.map((s) => s.base64) : undefined }),
      });
      const data = await res.json();
      if (!res.ok) setResult(emptyResult({ error: data.error }));
      else if (data.notice) setResult(emptyResult({ notice: data.notice }));
      else setResult(data);
    } catch {
      setResult(
        shots.length
          ? emptyResult({ notice: "unread" })
          : emptyResult({ error: fr ? "Erreur réseau, réessayez." : "Network error, please retry." }),
      );
    } finally {
      setBusy(false);
    }
  }

  const reason = result
    ? result.summary || result.red_flags[0]?.why || result.keywordHits[0]?.label[lang] || (fr ? "Aucun signal d'alerte évident trouvé." : "No obvious red flag found.")
    : "";
  const many = shots.length > 1;
  const checkLabel = busy
    ? fr ? "Analyse…" : "Checking…"
    : shots.length
      ? fr ? (many ? "Vérifier ces captures" : "Vérifier cette capture") : many ? "Check these screenshots" : "Check this screenshot"
      : fr ? "Vérifier ce message" : "Check this message";
  const pasteKey = mac ? "Cmd+V" : "Ctrl+V";

  return (
    <div className="flex flex-col gap-4">
      <ToolHeading
        tool={fr ? "Arnaques" : "Scam Checker"}
        icon={ShieldAlertIcon}
        title={fr ? "Vérificateur d'arnaque" : "Scam Checker"}
        sub={
          <p>
            {fr
              ? "Ajoutez une capture d'écran de l'annonce ou des messages du propriétaire, ou collez le texte. Nous cherchons les signes d'arnaque classiques. Si possible, masquez les noms et les numéros de téléphone."
              : "Add a screenshot of the listing or the landlord's messages, or paste the text. We look for the classic scam signs. Crop out names and phone numbers if you can."}
          </p>
        }
      />

      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          void addFiles(files);
        }}
      />

      {shots.length === 0 ? (
        <div className="flex flex-col items-center gap-3">
          <button
            ref={addRef}
            type="button"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); void addFiles([...e.dataTransfer.files]); }}
            disabled={busy || preparing}
            aria-describedby="shot-hint"
            className={cn(
              "flex w-full flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed border-border px-4 py-6 text-center transition-colors hover:border-brand hover:bg-brand/5 focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60",
              dragging && "border-brand bg-brand/5",
            )}
          >
            <ImageIcon aria-hidden className="size-7 text-brand" />
            <span className="text-lg font-semibold text-brand">
              {preparing ? (fr ? "Préparation…" : "Preparing…") : fr ? "Ajouter une capture d'écran" : "Add a screenshot"}
            </span>
            <span id="shot-hint" className="text-sm text-muted-foreground">
              {fr ? "WhatsApp, Facebook, Leboncoin… Jusqu'à 3." : "WhatsApp, Facebook, Leboncoin… Up to 3."}
              {/* Only with a mouse: phones have no Ctrl+V. */}
              <span className="hidden pointer-fine:block">{fr ? `ou ${pasteKey}` : `or press ${pasteKey}`}</span>
            </span>
          </button>
          <p className="text-sm text-muted-foreground">{fr ? "ou collez le texte" : "or paste the text"}</p>
        </div>
      ) : (
        <ul className="flex flex-wrap gap-3" aria-label={fr ? "Vos captures d'écran" : "Your screenshots"}>
          {shots.map((s, i) => (
            <li key={s.id} className="relative">
              {/* A plain <img>: a local object URL, nothing for next/image to optimise. */}
              <img
                src={s.url}
                alt={fr ? `Capture ${i + 1}` : `Screenshot ${i + 1}`}
                className="h-32 w-24 rounded-xl border border-border object-cover object-top"
              />
              <button
                type="button"
                onClick={() => removeShot(s.id)}
                disabled={busy}
                aria-label={fr ? `Retirer la capture ${i + 1}` : `Remove screenshot ${i + 1}`}
                className="absolute -top-3 -right-3 flex size-11 items-center justify-center rounded-full focus-visible:outline-none [&:focus-visible>span]:ring-3 [&:focus-visible>span]:ring-ring"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-foreground text-background shadow">
                  <XIcon aria-hidden className="size-4" />
                </span>
              </button>
            </li>
          ))}
          {shots.length < MAX_IMAGES && (
            <li>
              <button
                ref={addRef}
                type="button"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); void addFiles([...e.dataTransfer.files]); }}
                disabled={busy || preparing}
                className={cn(
                  "flex h-32 w-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border text-sm text-muted-foreground hover:border-brand hover:text-brand focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60",
                  dragging && "border-brand text-brand",
                )}
              >
                <span className="flex items-center gap-1"><PlusIcon aria-hidden className="size-4" /> {preparing ? "…" : fr ? "Ajouter" : "Add"}</span>
                <span>{fr ? `${shots.length} sur 3` : `${shots.length} of 3`}</span>
              </button>
            </li>
          )}
        </ul>
      )}
      <p role="status" className={shotMessage.shown ? "-mt-1 text-sm text-destructive" : "sr-only"}>{shotMessage.text}</p>

      <Textarea
        value={text}
        onChange={(e) => { setText(e.target.value); if (result) setResult(null); }}
        placeholder={
          shots.length
            ? fr ? "Ajoutez autre chose (facultatif)" : "Add anything else (optional)"
            : fr ? "Collez le message ou l'annonce ici…" : "Paste the message or listing here…"
        }
        aria-label={
          shots.length
            ? fr ? "Ajoutez autre chose (facultatif)" : "Add anything else (optional)"
            : fr ? "Message ou annonce" : "Message or listing"
        }
        maxLength={6000}
        rows={shots.length ? 2 : 4}
        readOnly={busy}
        aria-busy={busy}
        className={cn("text-base md:text-sm", shots.length ? "min-h-16" : "min-h-28", busy && "shimmer-border")}
      />
      <div className="flex flex-wrap gap-2">
        <Button size="lg" className="h-11 flex-1 sm:flex-none" onClick={check} disabled={busy || preparing || !canCheck}>
          {checkLabel}
        </Button>
        {!text && !shots.length && <Button variant="outline" size="lg" className="h-11" onClick={() => setText(EXAMPLE)}>{fr ? "Essayer un exemple" : "Try an example"}</Button>}
        {(text || result || shots.length > 0) && !busy && (
          <Button variant="ghost" size="lg" className="h-11" onClick={clearAll}>
            <Trash2Icon data-icon="inline-start" /> {fr ? "Effacer" : "Clear"}
          </Button>
        )}
      </div>
      <div className="-mt-2 flex flex-col gap-0.5 text-xs text-muted-foreground">
        <p>{fr ? "Les captures sont envoyées à notre fournisseur d'IA pour être lues. Nous ne les conservons pas." : "Screenshots are sent to our AI provider to be read. We don't keep them."}</p>
        <p>
          {fr
            ? `Votre dernière vérification reste sur cet appareil ${SAVED_DAYS} jours (sans les captures).`
            : `Your last check stays on this device for ${SAVED_DAYS} days (without the screenshots).`}
        </p>
      </div>

      <div aria-live="polite" className="flex flex-col gap-4">
      {(result?.error || result?.notice) && (
        <p ref={verdictRef} tabIndex={-1} className="scroll-mt-24 rounded-2xl border border-border bg-muted px-4 py-3 text-sm outline-none">
          {result.error || NOTICE_TEXT[result.notice!][lang]}
        </p>
      )}

      {result && !result.error && !result.notice && (() => {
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
            {result.screenshotUnread && (
              <p className="rounded-xl bg-background/60 px-3 py-2">
                {fr
                  ? "Nous n'avons pas pu lire votre capture : ce résultat vient seulement du texte que vous avez tapé."
                  : "We couldn't read your screenshot: this result comes only from the text you typed."}
              </p>
            )}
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

            {result.transcript && (
              <details className="group rounded-xl border border-border bg-background/60">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-3 font-medium">
                  {fr ? "Ce que nous avons lu" : "What we read in your screenshot"}
                  <ChevronDownIcon aria-hidden className="size-4 transition-transform group-open:rotate-180" />
                </summary>
                <p className="border-t border-border px-3 py-2 whitespace-pre-wrap text-muted-foreground">{result.transcript}</p>
              </details>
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
