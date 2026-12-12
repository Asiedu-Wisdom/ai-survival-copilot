"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2Icon, MessageCircleQuestionIcon, Trash2Icon } from "lucide-react";
import { ToolHeading } from "@/components/ToolHeading";
import { Answer } from "@/components/Answer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Shimmer } from "@/components/ui/shimmer";
import { Message, MessageContent, MessageGroup } from "@/components/ui/message";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { useCity } from "@/lib/useCity";
import { CITIES } from "@/lib/cities";
import { loadSaved, SAVED_DAYS, SAVED_KEYS, storeSaved } from "@/lib/saved";

const SAVE_KEY = SAVED_KEYS.ask;

type Turn = { role: "user" | "assistant"; content: string };

const EXAMPLES = [
  "I just arrived with a Ghanaian passport. No French bank account yet, and I want CAF. What do I do first?",
  "My titre de séjour expires in 6 weeks and I haven't applied. What should I do?",
  "A landlord wants a deposit by Western Union before I visit. Is this a scam?",
  "Je viens d'arriver, comment valider mon visa VLS-TS ?",
  "Can I work as a student? How many hours?",
];

export default function ChatPage() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const [city] = useCity();
  const [restored, setRestored] = useState(false);

  // Bring back this device's conversation from the last few days.
  useEffect(() => {
    const saved = loadSaved<Turn[]>(SAVE_KEY);
    if (Array.isArray(saved)) {
      const clean = saved.filter((t) => (t?.role === "user" || t?.role === "assistant") && typeof t.content === "string").slice(-40);
      const last = clean[clean.length - 1];
      // An answer cut off by leaving the page mid-stream: say so instead of showing nothing.
      if (last?.role === "assistant" && !last.content) last.content = "This answer was interrupted. Please ask again. / Réponse interrompue, reposez la question.";
      if (last?.role === "user") clean.push({ role: "assistant", content: "This answer was interrupted. Please ask again. / Réponse interrompue, reposez la question." });
      setTurns(clean);
    }
    setRestored(true);
  }, []);

  // Save after every change (including mid-answer), only once the saved copy was read.
  useEffect(() => {
    if (restored) storeSaved(SAVE_KEY, turns.length ? turns : null);
  }, [turns, restored]);

  // Landing-page example links arrive as /ask?q=<question>: pre-fill, never auto-send.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setInput(q.slice(0, 4000));
  }, []);

  // Follow the stream only if the reader is already near the bottom.
  const nearBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const history: Turn[] = [...turns, { role: "user", content: q }];
    setTurns([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, city }),
      });
      if (!res.ok || !res.body) {
        const msg = await res.text();
        setTurns([...history, { role: "assistant", content: msg || "Error, please retry." }]);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        const follow = nearBottom();
        setTurns([...history, { role: "assistant", content: answer }]);
        if (follow) endRef.current?.scrollIntoView({ block: "end" });
      }
    } catch {
      setTurns([...history, { role: "assistant", content: "Network error, please retry. / Erreur réseau, réessayez." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <ToolHeading
        tool="Ask"
        icon={MessageCircleQuestionIcon}
        title="Ask a question"
        sub={
          <p>
            Visa validation, CVEC, bank, CAF, Ameli, titre de séjour, housing scams. Every answer lists its official sources.
            {city !== "other" && <> Local details for <strong className="text-foreground">{CITIES[city].name}</strong>.</>}
            <br />
            Posez vos questions en français ou en anglais.
          </p>
        }
      />

      {turns.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <Button key={e} variant="outline" className="h-auto min-h-11 max-w-full rounded-2xl py-2 text-left whitespace-normal" onClick={() => send(e)}>
              {e}
            </Button>
          ))}
        </div>
      )}

      <MessageGroup className="gap-4" aria-live="polite" aria-busy={busy}>
        {turns.map((t, i) =>
          t.role === "user" ? (
            <Message key={i} align="end">
              <MessageContent>
                <Bubble align="end">
                  <BubbleContent className="whitespace-pre-wrap">{t.content}</BubbleContent>
                </Bubble>
              </MessageContent>
            </Message>
          ) : (
            <Message key={i} align="start">
              <MessageContent>
                <Bubble align="start" variant="ghost">
                  <BubbleContent className="w-full">
                    {t.content ? (
                      <Answer text={t.content} streaming={busy && i === turns.length - 1} />
                    ) : (
                      <div className="flex flex-col gap-2" role="status">
                        <Shimmer className="text-sm font-medium">Reading our notes from official sites (service-public.fr, caf.fr, ameli.fr)…</Shimmer>
                        <Shimmer className="text-xs">Lecture de nos fiches tirées des sites officiels…</Shimmer>
                        <Skeleton className="h-4 w-11/12" />
                        <Skeleton className="h-4 w-4/5" />
                        <Skeleton className="h-4 w-2/3" />
                      </div>
                    )}
                  </BubbleContent>
                </Bubble>
              </MessageContent>
            </Message>
          ),
        )}
        {/* scroll-margin keeps the end of the answer above the sticky input */}
        <div ref={endRef} className="scroll-mb-40" />
      </MessageGroup>

      {turns.length > 0 && (
        <Button
          variant="ghost"
          size="lg"
          className="h-11 self-start"
          disabled={busy}
          onClick={() => { setTurns([]); setInput(""); }}
        >
          <Trash2Icon data-icon="inline-start" /> Clear history / Effacer l&apos;historique
        </Button>
      )}

      <form
        className="sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] standalone:bottom-[calc(4.5rem+env(safe-area-inset-bottom))] flex items-end gap-2 rounded-2xl bg-background/95 p-1 backdrop-blur"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          placeholder="Describe your situation… / Décrivez votre situation…"
          maxLength={4000}
          className="min-h-12 flex-1 text-base md:text-sm"
        />
        <Button type="submit" size="lg" className="h-12 min-w-16 px-4 font-semibold" disabled={busy || !input.trim()} aria-label={busy ? "Answering, please wait" : "Ask"}>
          {busy ? <Loader2Icon aria-hidden className="size-5 animate-spin motion-reduce:animate-none" /> : "Ask"}
        </Button>
      </form>
      <p className="-mt-2 text-xs text-muted-foreground">
        Your question is sent to an AI service to answer it. Don&apos;t include passport or bank numbers. This chat stays on this device for {SAVED_DAYS} days. / Votre question est envoyée à un service d&apos;IA. La conversation reste sur cet appareil {SAVED_DAYS} jours.
      </p>
    </div>
  );
}
