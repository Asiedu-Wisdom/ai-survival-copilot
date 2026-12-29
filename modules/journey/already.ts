// "What have you already done?": the last onboarding question for students already in France.
// Pure, so onboarding, Profile and the tests use the same list.
import { buildJourney, type JourneyTask, type ProgressMap } from "./engine.ts";
import { notOpenYet } from "./lateness.ts";
import type { Profile } from "./timeline.ts";

/** Steps the question leaves out: still to come (renewal, change of status), or not a box you tick (housing). */
export const NOT_ASKED: ReadonlySet<string> = new Set(["housing", "renewal", "aps-change-status"]);

/**
 * The steps the question lists, from the journey these answers build. Steps not open yet (the tax
 * declaration before April) are left out. Nothing is ticked in advance except steps already saved
 * as done (as they count today: a CVEC tick from last year doesn't).
 */
export function alreadyList(p: Profile, progress: ProgressMap, today: string): JourneyTask[] {
  return buildJourney(p, progress, today).tasks.filter((x) => !NOT_ASKED.has(x.id) && !notOpenYet(x));
}

/**
 * Progress with the ticks applied: ticked steps are done; a step that was done and is now unticked
 * is not started. In progress, not applicable and notes are left alone. `list` is alreadyList().
 */
export function withTicks(progress: ProgressMap, list: JourneyTask[], ticks: ReadonlySet<string> | null, now: string): ProgressMap {
  if (!ticks) return progress;
  const out = { ...progress };
  for (const x of list) {
    if (ticks.has(x.id) && x.savedStatus !== "done") out[x.id] = { ...out[x.id], status: "done", completedAt: now };
    else if (!ticks.has(x.id) && x.savedStatus === "done") {
      const rest = { ...out[x.id] };
      delete rest.completedAt;
      out[x.id] = { ...rest, status: "not_started" };
    }
  }
  return out;
}
