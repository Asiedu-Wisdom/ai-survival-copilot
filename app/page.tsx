"use client";

import { useRef, useState } from "react";
import { Answer } from "@/components/Answer";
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
    <>
      <h1>Your first months in France, step by step</h1>
      <p className="sub">
        Ask in English or French: visa validation, CVEC, bank, CAF, Ameli, titre de séjour, housing scams. Every answer lists its official sources.
        {city !== "other" && <> Local details for <strong>{CITIES[city].name}</strong>.</>}
        <br />
        Posez vos questions en français ou en anglais. Don&apos;t share passport numbers or bank details here.
      </p>

      {turns.length === 0 && (
        <div className="chips">
          {EXAMPLES.map((e) => (
            <button key={e} className="chip" onClick={() => send(e)}>
              {e}
            </button>
          ))}
        </div>
      )}

      <div className="msgs">
        {turns.map((t, i) =>
          t.role === "user" ? (
            <div key={i} className="msg user">{t.content}</div>
          ) : (
            <div key={i} className="msg">
              {t.content ? (
                <Answer text={t.content} streaming={busy && i === turns.length - 1} />
              ) : (
                <div className="searching">
                  <span className="spinner" aria-hidden />
                  <span>
                    Checking official French administration sources (service-public.fr, caf.fr, ameli.fr…)
                    <br />
                    <small>Vérification des sources officielles de l&apos;administration française…</small>
                  </span>
                </div>
              )}
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>

      <form
        className="ask"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <textarea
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
        />
        <button className="primary" disabled={busy || !input.trim()}>
          {busy ? "…" : "Ask"}
        </button>
      </form>
    </>
  );
}
