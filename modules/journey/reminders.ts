// Reminders for the bell in the top bar: which open steps need attention now, most serious first.
// Pure: the caller passes the journey, the profile and today's date (YYYY-MM-DD).
import type { Journey, JourneyTask } from "./engine.ts";
import { isFinished, lateness } from "./lateness.ts";
import type { Profile } from "./timeline.ts";

/**
 * Why a reminder shows, in priority order:
 * deadline-passed  the legal deadline has passed
 * deadline-soon    the legal deadline is within 30 days (also for steps waiting on another step)
 * permit-ends      the visa or permit ends within 90 days (or has ended)
 * late             the recommended date has passed
 * soon             the recommended date is within 7 days
 */
export const REASONS = ["deadline-passed", "deadline-soon", "permit-ends", "late", "soon"] as const;
export type Reason = (typeof REASONS)[number];

export interface Reminder {
  /** Step, reason and date together: a new date or a new reason is a new, unread reminder. */
  id: string;
  reason: Reason;
  /** The date the reason is about (deadline, recommended date or permit end). */
  date: string;
  /** The step it's about. Absent for "permit-ends" when the journey has no renewal step. */
  task?: JourneyTask;
  href: string;
}

const DAY = 86_400_000;
/** Whole days from `today` to `date` (negative when it's past). */
export function daysUntil(date: string, today: string): number {
  return Math.round((Date.parse(date + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / DAY);
}

/** The one reminder a step gets, or null. Waiting steps only get legal-deadline reminders. */
function reasonFor(t: JourneyTask, today: string): { reason: Reason; date: string } | null {
  if (isFinished(t)) return null;
  if (t.hardDeadline) {
    const d = daysUntil(t.hardDeadline, today);
    if (d < 0) return { reason: "deadline-passed", date: t.hardDeadline };
    if (d <= 30) return { reason: "deadline-soon", date: t.hardDeadline };
  }
  if (t.status === "blocked") return null;
  const d = daysUntil(t.due, today);
  // Long past a date that was only a recommendation: "When you can", so no reminder.
  if (d < 0) return lateness(t, today) === "late" ? { reason: "late", date: t.due } : null;
  if (d <= 7) return { reason: "soon", date: t.due };
  return null;
}

/** The renewal step, if this journey has one. */
const RENEWAL_TASK = "renewal";

export function reminders(journey: Journey, profile: Profile | null | undefined, today: string): Reminder[] {
  const out: Reminder[] = [];
  for (const task of journey.tasks) {
    const r = reasonFor(task, today);
    if (r) out.push({ id: `${task.id}:${r.reason}:${r.date}`, ...r, task, href: `/journey/task/${task.id}` });
  }
  const end = profile?.nationality !== "eu" ? profile?.permitExpiry : undefined;
  if (end && daysUntil(end, today) <= 90) {
    const renewal = journey.tasks.find((t) => t.id === RENEWAL_TASK && !isFinished(t));
    const done = journey.tasks.some((t) => t.id === RENEWAL_TASK && isFinished(t));
    if (!done) out.push({ id: `permit:permit-ends:${end}`, reason: "permit-ends", date: end, task: renewal, href: renewal ? `/journey/task/${renewal.id}` : "/ask" });
  }
  const rank = (r: Reason) => REASONS.indexOf(r);
  return out.sort((a, b) => rank(a.reason) - rank(b.reason) || a.date.localeCompare(b.date));
}

/** Read ids that still apply. Ids of reminders that no longer show are dropped, so the list stays small. */
export function pruneRead(read: readonly string[], current: readonly Reminder[]): string[] {
  const ids = new Set(current.map((r) => r.id));
  return read.filter((id) => ids.has(id));
}

/** The number on the bell: unread reminders, "9+" above nine, nothing at zero. */
export function badge(unread: number): string {
  return unread <= 0 ? "" : unread > 9 ? "9+" : String(unread);
}
