// How late an open step is. Plain module (no React), shared by the screens and the reminders.
import type { JourneyTask } from "./engine.ts";

/** Done and not applicable: nothing left to do, so never late and never reminded. */
export const isFinished = (t: Pick<JourneyTask, "savedStatus">) => t.savedStatus === "done" || t.savedStatus === "not_applicable";

/** A recommended date that passed longer ago than this stops being shouted about (no legal deadline only). */
export const SOFT_LATE_DAYS = 30;

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86_400_000);

/**
 * How late an open task is.
 * "deadline": its legal deadline has passed (serious).
 * "late": only the recommended date has passed.
 * "anytime": no legal deadline, and the recommended date passed more than 30 days ago. The old date
 *   no longer means much (a student who arrived months ago), so screens say "When you can" instead
 *   and the bell stays quiet. Steps marked `strictDue` (the tax declaration) never become "anytime".
 * null: on time, or finished.
 */
export function lateness(t: Pick<JourneyTask, "savedStatus" | "hardDeadline" | "due"> & Partial<Pick<JourneyTask, "strictDue">>, today: string): "deadline" | "late" | "anytime" | null {
  if (isFinished(t)) return null;
  if (t.hardDeadline && t.hardDeadline < today) return "deadline";
  if (t.due < today) return !t.hardDeadline && !t.strictDue && daysBetween(t.due, today) > SOFT_LATE_DAYS ? "anytime" : "late";
  return null;
}

/** A step that isn't open yet (the tax declaration before April): the engine shows it as waiting with nothing to wait on. */
export const notOpenYet = (t: Pick<JourneyTask, "status" | "blockedBy" | "opensOn">) => t.status === "blocked" && t.blockedBy.length === 0 && !!t.opensOn;
