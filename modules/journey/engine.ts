// Builds a student's journey: their tasks grouped into stages, each with a status, plus progress.
// Pure functions, no storage, no dates read from the clock: the caller passes "today" where it matters.
import { buildTimeline, type Profile, type Task } from "./timeline.ts";
import { IN_FRANCE_V1, type JourneyTemplate, type StageId } from "./stages.ts";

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
  /** The status to show. "blocked" when a prerequisite is neither done nor marked not applicable. */
  status: TaskStatus;
  /** What the student saved, before the blocked check. */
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

export function buildJourney(profile: Profile, progress: ProgressMap = {}, template: JourneyTemplate = IN_FRANCE_V1): Journey {
  const timeline = buildTimeline(profile);
  const tasks: JourneyTask[] = timeline.map((t) => {
    const stage = template.taskStage[t.id];
    if (!stage) throw new Error(`Task "${t.id}" has no stage in template ${template.id} v${template.version}`);
    const saved = progress[t.id]?.status ?? "not_started";
    const blockedBy = finished(saved) ? [] : t.dependencies.filter((d) => !finished(progress[d]?.status));
    return {
      ...t,
      stage,
      savedStatus: saved,
      status: blockedBy.length ? "blocked" : saved,
      blockedBy,
      progress: progress[t.id],
    };
  });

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
