"use client";

import { useRef, useState } from "react";
import { Answer } from "@/components/Answer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Shimmer } from "@/components/ui/shimmer";
import { Message, MessageContent, MessageGroup } from "@/components/ui/message";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { useCity } from "@/lib/useCity";
import { CITIES } from "@/lib/cities";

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
        setTurns([...history, { role: "assistant", content: answer }]);
        endRef.current?.scrollIntoView({ block: "end" });
      }
    } catch {
      setTurns([...history, { role: "assistant", content: "Network error, please retry. / Erreur réseau, réessayez." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Your first months in France, step by step</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ask in English or French: visa validation, CVEC, bank, CAF, Ameli, titre de séjour, housing scams. Every answer lists its official sources.
          {city !== "other" && <> Local details for <strong className="text-foreground">{CITIES[city].name}</strong>.</>}
          <br />
          Posez vos questions en français ou en anglais. Don&apos;t share passport numbers or bank details here.
        </p>
      </div>

      {turns.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <Button key={e} variant="outline" className="h-auto max-w-full py-2 text-left whitespace-normal" onClick={() => send(e)}>
              {e}
            </Button>
          ))}
        </div>
      )}

      <MessageGroup className="gap-4">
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
                        <Shimmer className="text-sm font-medium">Checking official French administration sources (service-public.fr, caf.fr, ameli.fr…)</Shimmer>
                        <Shimmer className="text-xs">Vérification des sources officielles de l&apos;administration française…</Shimmer>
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
        <div ref={endRef} />
      </MessageGroup>

      <form
        className="sticky bottom-2 flex items-end gap-2 rounded-xl bg-background/95 p-1 backdrop-blur"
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
        <Button type="submit" size="lg" className="h-12 px-4" disabled={busy || !input.trim()}>
          {busy ? "…" : "Ask"}
        </Button>
      </form>
    </div>
  );
}
