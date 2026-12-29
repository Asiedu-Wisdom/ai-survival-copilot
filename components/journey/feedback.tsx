"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CheckIcon, PartyPopperIcon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/useLang";
import type { JourneyTask, SavedStatus } from "@/modules/journey/engine";
import { STAGE_LABELS } from "@/modules/journey/stages";
import { COPY } from "@/modules/journey/journey.copy";
import { useJourney } from "@/modules/journey/useJourney";
import { notOpenYet } from "@/modules/journey/lateness";
import { monthName } from "@/components/journey/parts";

interface Toast {
  id: number;
  message: string;
  detail?: string;
  tone?: "plain" | "success" | "party";
  action?: { label: string; run: () => void };
}

interface FeedbackContext {
  toast: (t: Omit<Toast, "id">) => void;
  celebrate: () => void;
}

const Ctx = createContext<FeedbackContext | null>(null);

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Confetti pieces: fixed positions and timings, so nothing is random between renders. */
const PIECES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 9) * 40,
  drift: ((i * 53) % 120) - 60,
  spin: 360 + ((i * 97) % 540),
  color: ["var(--brand)", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#0ea5e9"][i % 6],
  wide: i % 3 === 0,
}));

/** Toasts with Undo, and a short confetti burst for big moments. One toast at a time. */
export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [lang] = useLang();
  const [current, setCurrent] = useState<Toast | null>(null);
  const [burst, setBurst] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const seq = useRef(0);

  const toast = useCallback((t: Omit<Toast, "id">) => {
    clearTimeout(timer.current);
    const id = ++seq.current;
    setCurrent({ ...t, id });
    timer.current = setTimeout(() => setCurrent((c) => (c?.id === id ? null : c)), t.action ? 6000 : 4000);
  }, []);
  const celebrate = useCallback(() => {
    if (!reducedMotion()) setBurst((b) => b + 1);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!burst) return;
    const id = setTimeout(() => setBurst(0), 2200);
    return () => clearTimeout(id);
  }, [burst]);

  const value = useMemo(() => ({ toast, celebrate }), [toast, celebrate]);
  const Icon = current?.tone === "party" ? PartyPopperIcon : current?.tone === "success" ? CheckIcon : null;

  return (
    <Ctx.Provider value={value}>
      {children}
      {burst > 0 && (
        <div key={burst} aria-hidden className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
          {PIECES.map((p, i) => (
            <span
              key={i}
              className="confetti absolute -top-4 block rounded-[2px]"
              style={{
                left: `${p.left}%`,
                width: p.wide ? 10 : 7,
                height: p.wide ? 6 : 12,
                background: p.color,
                animationDelay: `${p.delay}ms`,
                ["--drift" as string]: `${p.drift}px`,
                ["--spin" as string]: `${p.spin}deg`,
              }}
            />
          ))}
        </div>
      )}
      {/* Always in the page, so screen readers announce what appears in it. */}
      <div
        role="status"
        aria-live="polite"
        className="no-print pointer-events-none fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 max-md:bottom-[calc(5rem+env(safe-area-inset-bottom))]"
      >
        {current && (
          <div key={current.id} className="toast-in pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-foreground py-2.5 pr-2 pl-4 text-background shadow-xl">
            {Icon && (
              <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", current.tone === "party" ? "bg-amber-400 text-black" : "bg-brand text-brand-foreground")}>
                <Icon aria-hidden className="size-4" strokeWidth={2.5} />
              </span>
            )}
            <span className="flex min-w-0 flex-1 flex-col py-0.5">
              <span className="text-sm leading-snug font-semibold">{current.message}</span>
              {current.detail && <span className="text-xs leading-snug opacity-75">{current.detail}</span>}
            </span>
            {current.action && (
              <button
                type="button"
                onClick={() => { current.action?.run(); setCurrent(null); }}
                className="h-10 shrink-0 rounded-xl px-3 text-sm font-semibold text-brand-light hover:bg-background/10"
              >
                {current.action.label}
              </button>
            )}
            <button type="button" aria-label={COPY[lang].feedback.dismiss} onClick={() => setCurrent(null)} className="flex size-10 shrink-0 items-center justify-center rounded-xl opacity-70 hover:bg-background/10 hover:opacity-100">
              <XIcon aria-hidden className="size-4" />
            </button>
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}

export function useFeedback() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useFeedback needs <FeedbackProvider>");
  return c;
}

/**
 * Change a step's status with feedback: a toast with Undo, and confetti when it completes a
 * stage or the whole journey. Every screen uses this, so the feedback is the same everywhere.
 */
export function useChangeStatus() {
  const [lang] = useLang();
  const t = COPY[lang];
  const { data, journey, setTaskStatus } = useJourney();
  const { toast, celebrate } = useFeedback();

  return useCallback(
    (task: JourneyTask, status: SavedStatus) => {
      if (!journey || task.savedStatus === status) return;
      // Not open yet (the tax declaration before April): it can't be done, so say why.
      if (notOpenYet(task) && (status === "done" || status === "in_progress")) {
        toast({ message: t.statusHelp.notOpen(monthName(task.opensOn!, lang)), detail: task.title[lang] });
        return;
      }
      const before = data.progress[task.id];
      const undo = { label: t.feedback.undo, run: () => setTaskStatus(task.id, before?.status ?? "not_started", before?.naReason) };
      setTaskStatus(task.id, status);

      if (status !== "done") {
        toast({ message: t.feedback.status(t.status[status]), detail: task.title[lang], action: undo });
        return;
      }
      // Count what the journey will look like after this change.
      const stage = journey.stages.find((s) => s.id === task.stage);
      const wasCounted = task.savedStatus !== "not_applicable";
      const stageDone = stage ? stage.done + 1 : 0;
      const stageTotal = stage ? stage.total + (wasCounted ? 0 : 1) : 0;
      const allDone = journey.stages.reduce((n, s) => n + s.done, 0) + 1;
      const allTotal = journey.stages.reduce((n, s) => n + s.total, 0) + (wasCounted ? 0 : 1);

      if (allDone === allTotal) {
        celebrate();
        toast({ tone: "party", message: t.home.allDone, detail: t.feedback.done(task.title[lang]), action: undo });
      } else if (stage && stageDone === stageTotal) {
        celebrate();
        const next = journey.stages.find((s) => s.id !== stage.id && s.total > 0 && s.done < s.total);
        toast({
          tone: "party",
          message: t.feedback.stageDone(STAGE_LABELS[stage.id][lang]),
          detail: next ? t.feedback.stageNext(STAGE_LABELS[next.id][lang]) : undefined,
          action: undo,
        });
      } else {
        toast({ tone: "success", message: t.feedback.done(task.title[lang]), detail: t.home.overall(allDone, allTotal), action: undo });
      }
    },
    [journey, data.progress, setTaskStatus, toast, celebrate, t, lang],
  );
}
