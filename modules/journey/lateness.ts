// How late an open step is. Plain module (no React), shared by the screens and the reminders.
import type { JourneyTask } from "./engine.ts";

/** Done and not applicable: nothing left to do, so never late and never reminded. */
export const isFinished = (t: Pick<JourneyTask, "savedStatus">) => t.savedStatus === "done" || t.savedStatus === "not_applicable";

/**
 * How late an open task is. "deadline": its legal deadline has passed (serious).
 * "late": only the recommended date has passed. null: on time, or finished.
 */
export function lateness(t: Pick<JourneyTask, "savedStatus" | "hardDeadline" | "due">, today: string): "deadline" | "late" | null {
  if (isFinished(t)) return null;
  if (t.hardDeadline && t.hardDeadline < today) return "deadline";
  if (t.due < today) return "late";
  return null;
}
