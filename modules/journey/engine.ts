// Builds a student's journey: their tasks grouped into stages, each with a status, plus progress.
// Pure functions, no storage, no dates read from the clock: the caller passes "today" where it matters.
import { academicYear, buildTimeline, isSettledProfile, type Profile, type Task } from "./timeline.ts";
import { FROM_ABROAD, FROM_GHANA, IN_FRANCE, type JourneyTemplate, type StageId } from "./stages.ts";
import { buildPreDeparture } from "./predeparture.ts";
import { abroadRoute, buildAbroad } from "./abroad.ts";
import type { About } from "./about.ts";

/** What a student can set on a task. "blocked" is never saved: it is worked out from dependencies. */
export const SAVED_STATUSES = ["not_started", "in_progress", "done", "not_applicable"] as const;
export type SavedStatus = (typeof SAVED_STATUSES)[number];
export type TaskStatus = SavedStatus | "blocked";

export interface TaskProgress {
  status: SavedStatus;
  naReason?: string;
  note?: string;
  completedAt?: string; // ISO timestamp
}
/** Saved progress, keyed by task id. Tasks with no entry are not started. */
export type ProgressMap = Record<string, TaskProgress>;

export interface JourneyTask extends Task {
  stage: StageId;
  /**
   * The status to show. "blocked" when a prerequisite is neither done nor marked not applicable,
   * or when the step isn't open yet (`opensOn` is after today; `blockedBy` is then empty).
   */
  status: TaskStatus;
  /** What the student saved, as it counts today (a CVEC tick from last year counts as not started), before the blocked check. */
  savedStatus: SavedStatus;
  /** Prerequisites still open. Empty unless the task is blocked. */
  blockedBy: string[];
  progress?: TaskProgress;
}

export interface StageProgress {
  id: StageId;
  tasks: JourneyTask[];
  done: number;
  /** Tasks that count: everything except "not applicable". */
  total: number;
  /** 0–100, or null when no task in the stage counts. */
  percent: number | null;
}

export interface Journey {
  templateId: string;
  templateVersion: number;
  stages: StageProgress[];
  tasks: JourneyTask[];
  /** Saved progress for tasks this profile no longer has. Kept, never deleted, in case the profile changes back. */
  archived: string[];
}

export const isSavedStatus = (x: unknown): x is SavedStatus => typeof x === "string" && (SAVED_STATUSES as readonly string[]).includes(x);

/** Done and not applicable both count as finished, so they never block a later task. */
const finished = (s: SavedStatus | undefined) => s === "done" || s === "not_applicable";

/**
 * Whether a saved tick still counts today. Some steps come back every year:
 * - cvec: from 1 July, a tick made before 1 May of that year was for the previous academic year.
 * - steps that open on a date (the tax declaration): a tick counts only if made after the step opened.
 * Ticks with no time (old share links) always count. The saved progress itself is never changed.
 */
export function tickCounts(task: Pick<Task, "id" | "opensOn">, p: TaskProgress | undefined, today: string): boolean {
  if (p?.status !== "done") return false;
  const at = p.completedAt?.slice(0, 10);
  if (!at) return true;
  if (task.id === "cvec") return at >= `${academicYear(today)}-05-01`;
  if (task.opensOn) return at >= task.opensOn;
  return true;
}

/**
 * The template for this student. Students coming to France get the before-departure stages: Ghana has
 * its own, every other country and EU citizens share one. No country given: the in-France steps only.
 */
export function templateFor(profile: Profile, about: About = {}): JourneyTemplate {
  const route = abroadRoute(profile, about);
  return route === "ghana" ? FROM_GHANA : route ? FROM_ABROAD : IN_FRANCE;
}

/** Every dated step for this student, before departure first (the calendar uses this too). */
export function timelineFor(profile: Profile, about: About = {}, today: string = profile.arrivalDate, template = templateFor(profile, about)): Task[] {
  const before = template.id === FROM_GHANA.id ? buildPreDeparture(profile, about) : template.id === FROM_ABROAD.id ? buildAbroad(profile, about) : [];
  return [...before, ...buildTimeline(profile, today)];
}

/**
 * @param today YYYY-MM-DD. Yearly steps (CVEC, tax declaration) depend on it. Defaults to the
 * arrival date so the function stays pure; screens and the calendar pass the real date.
 */
export function buildJourney(
  profile: Profile,
  progress: ProgressMap = {},
  today: string = profile.arrivalDate,
  about: About = {},
  template: JourneyTemplate = templateFor(profile, about),
): Journey {
  const timeline = timelineFor(profile, about, today, template);
  // Settled students have no "first weeks": those steps are for this year.
  const settled = isSettledProfile(profile);

  // What counts today: a tick that no longer counts shows as not started (with a new date for the CVEC).
  const effective: Record<string, SavedStatus | undefined> = {};
  const due: Record<string, string> = {};
  for (const t of timeline) {
    const saved = progress[t.id]?.status;
    if (saved === "done" && !tickCounts(t, progress[t.id], today)) {
      effective[t.id] = "not_started";
      if (t.id === "cvec") due[t.id] = `${academicYear(today)}-09-01`;
    } else effective[t.id] = saved;
  }

  const tasks: JourneyTask[] = timeline.map((t) => {
    const mapped = template.taskStage[t.id];
    if (!mapped) throw new Error(`Task "${t.id}" has no stage in template ${template.id} v${template.version}`);
    const stage: StageId = settled && (mapped === "arrival" || mapped === "settle-in") ? "this-year" : mapped;
    const saved = effective[t.id] ?? "not_started";
    const blockedBy = finished(saved) ? [] : t.dependencies.filter((d) => !finished(effective[d] ?? progress[d]?.status));
    // Not open yet (the tax declaration before April): shown as waiting, and it can't be ticked.
    const notOpen = !finished(saved) && !!t.opensOn && today < t.opensOn;
    return {
      ...t,
      due: due[t.id] ?? t.due,
      stage,
      savedStatus: saved,
      status: blockedBy.length || notOpen ? "blocked" : saved,
      blockedBy,
      progress: progress[t.id],
    };
  });
  // A CVEC tick from last year moved its date: keep the list in date order.
  if (Object.keys(due).length) tasks.sort((a, b) => a.due.localeCompare(b.due) || Number(!!b.urgent) - Number(!!a.urgent));

  const stages = template.stages.map((id): StageProgress => {
    const list = tasks.filter((t) => t.stage === id);
    const counted = list.filter((t) => t.savedStatus !== "not_applicable");
    const done = counted.filter((t) => t.savedStatus === "done").length;
    return { id, tasks: list, done, total: counted.length, percent: counted.length ? Math.round((done / counted.length) * 100) : null };
  });

  const ids = new Set(tasks.map((t) => t.id));
  const archived = Object.keys(progress).filter((id) => !ids.has(id)).sort();
  return { templateId: template.id, templateVersion: template.version, stages, tasks, archived };
}

/** Overall progress across all stages (not applicable tasks don't count). */
export function overallProgress(j: Journey): { done: number; total: number; percent: number | null } {
  const done = j.stages.reduce((n, s) => n + s.done, 0);
  const total = j.stages.reduce((n, s) => n + s.total, 0);
  return { done, total, percent: total ? Math.round((done / total) * 100) : null };
}

/** The first task the student can act on now: not finished, not blocked, earliest due date first. */
export function nextTask(j: Journey): JourneyTask | undefined {
  return j.tasks.find((t) => t.status === "not_started" || t.status === "in_progress");
}

/**
 * Open tasks with a recommended date or legal deadline between `today` and `today + days`,
 * plus any already overdue. `today` is YYYY-MM-DD.
 */
export function upcoming(j: Journey, today: string, days = 30): JourneyTask[] {
  const end = new Date(Date.parse(today) + days * 86_400_000).toISOString().slice(0, 10);
  return j.tasks
    .filter((t) => !finished(t.savedStatus))
    .filter((t) => t.due <= end || (t.hardDeadline !== undefined && t.hardDeadline <= end))
    .sort((a, b) => (a.hardDeadline ?? a.due).localeCompare(b.hardDeadline ?? b.due));
}

/** V1 kept only a list of done task ids. */
export function progressFromDone(done: Iterable<string>): ProgressMap {
  const map: ProgressMap = {};
  for (const id of done) map[id] = { status: "done" };
  return map;
}
