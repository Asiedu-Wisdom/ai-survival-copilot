// The journey as kept on this device (guests, and the offline copy for signed-in students).
// Pure: the caller passes the storage, so this runs in tests without a browser.
//
//   sc-timeline-v2       profile + task statuses, share-link encoding (lib/share.ts). Kept so older
//                        copies of the app, share links and the calendar export keep working.
//   sc-journey           everything V2 adds: notes, "not applicable" reasons, completion times, document statuses.
//   sc-timeline-updated  when this device's copy last changed (ms), to tell which copy is newer on sign-in.
//   sc-docs              V1 per-task document ticks. Read once, when sc-journey doesn't exist yet.
import { decodeState, encodeState, knownCountry, type SavedState } from "../../lib/share.ts";
import { isSavedStatus, type ProgressMap, type TaskProgress } from "./engine.ts";
import { docsFromV1, progressFromSaved } from "./rows.ts";
import type { Profile } from "./timeline.ts";
import { cleanAbout, type About } from "./about.ts";

export const STATE_KEY = "sc-timeline-v2";
export const JOURNEY_KEY = "sc-journey";
export const UPDATED_KEY = "sc-timeline-updated";
export const LEGACY_DOCS_KEY = "sc-docs";

export const DOC_STATUSES = ["needed", "ready", "not_needed"] as const;
export type DocStatus = (typeof DOC_STATUSES)[number];

export interface JourneyData {
  profile: Profile | null;
  progress: ProgressMap;
  /** Status per document id. Documents with no entry are "needed". */
  docs: Record<string, DocStatus>;
  /** What onboarding learned beyond the profile (about.ts). Optional: older copies have none. */
  about?: About;
}
export interface LocalJourney extends JourneyData {
  lang: "en" | "fr" | null;
  /** ms timestamp of the last change on this device, 0 if unknown. */
  updated: number;
}

type Store = Pick<Storage, "getItem" | "setItem">;

const get = (s: Store, k: string) => {
  try {
    return s.getItem(k);
  } catch {
    return null;
  }
};

/** Keeps only well-formed entries, so a damaged value can't break the app. */
export function cleanProgress(raw: unknown): ProgressMap {
  const map: ProgressMap = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return map;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>).slice(0, 500)) {
    if (id.length > 100 || !v || typeof v !== "object") continue;
    const { status, naReason, note, completedAt } = v as Record<string, unknown>;
    if (!isSavedStatus(status)) continue;
    const p: TaskProgress = { status };
    if (typeof naReason === "string" && naReason) p.naReason = naReason.slice(0, 200);
    if (typeof note === "string" && note) p.note = note.slice(0, 1000);
    if (typeof completedAt === "string") p.completedAt = completedAt;
    map[id] = p;
  }
  return map;
}

export function cleanDocStatuses(raw: unknown): Record<string, DocStatus> {
  const out: Record<string, DocStatus> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>).slice(0, 500)) {
    if (id.length <= 100 && (DOC_STATUSES as readonly unknown[]).includes(v)) out[id] = v as DocStatus;
  }
  return out;
}

/**
 * Reads the journey from this device. `fromLink` (a shared #s= link) replaces the profile and
 * statuses, as V1 did; notes and documents stay this device's.
 */
export function readLocal(storage: Store, fromLink?: SavedState | null): LocalJourney {
  const saved = fromLink ?? decodeState(get(storage, STATE_KEY));
  let extra: { progress?: unknown; docs?: unknown; about?: unknown } | null = null;
  try {
    extra = JSON.parse(get(storage, JOURNEY_KEY) ?? "null");
  } catch {}

  const fromState = saved ? progressFromSaved(saved) : {};
  let progress: ProgressMap;
  if (fromLink || !extra) {
    progress = fromState;
  } else {
    // V2 detail wins, but a task ticked by an older copy of the app (which only writes sc-timeline-v2) counts as done.
    progress = cleanProgress(extra.progress);
    for (const [id, p] of Object.entries(fromState)) if (p.status === "done" && progress[id]?.status !== "done") progress[id] = { ...progress[id], status: "done" };
  }
  // Keep notes and reasons from this device even when a link replaced the statuses.
  if (fromLink && extra) {
    const local = cleanProgress(extra.progress);
    for (const [id, p] of Object.entries(local)) {
      const status = progress[id]?.status ?? "not_started";
      if (p.note || p.naReason) progress[id] = { ...p, status };
    }
  }

  let docs: Record<string, DocStatus>;
  if (extra) docs = cleanDocStatuses(extra.docs);
  else {
    let legacy: Record<string, boolean> = {};
    try {
      legacy = JSON.parse(get(storage, LEGACY_DOCS_KEY) ?? "{}") ?? {};
    } catch {}
    docs = Object.fromEntries(docsFromV1(legacy).map((id) => [id, "ready" as const]));
  }

  return {
    profile: saved?.profile ?? null,
    progress,
    docs,
    // A link also replaces where the student is in their move (it picks the journey).
    about: fromLink?.about ? { ...cleanAbout(extra?.about), ...fromLink.about } : cleanAbout(extra?.about),
    lang: saved?.lang ?? null,
    updated: Number(get(storage, UPDATED_KEY)) || 0,
  };
}

const ids = (p: ProgressMap, status: TaskProgress["status"]) => Object.keys(p).filter((id) => p[id].status === status).slice(0, 50);

/** The share-link form of the journey (profile and statuses; no notes). */
export function toSaved(profile: Profile, progress: ProgressMap, lang: "en" | "fr", about: About = {}): SavedState {
  const route: SavedState["about"] = {};
  if (about.pathway) route.pathway = about.pathway;
  const country = knownCountry(about.residenceCountry);
  if (country) route.residenceCountry = country;
  return {
    profile, done: ids(progress, "done"), inProgress: ids(progress, "in_progress"), notApplicable: ids(progress, "not_applicable"), lang,
    ...(route.pathway || route.residenceCountry ? { about: route } : {}),
  };
}

/** Writes the journey to this device. Does nothing without a profile (the student hasn't set up yet). */
export function writeLocal(storage: Store, data: JourneyData, lang: "en" | "fr", updated: number): void {
  if (!data.profile) return;
  try {
    storage.setItem(STATE_KEY, encodeState(toSaved(data.profile, data.progress, lang, data.about)));
    storage.setItem(JOURNEY_KEY, JSON.stringify({ v: 1, progress: data.progress, docs: data.docs, about: data.about ?? {} }));
    storage.setItem(UPDATED_KEY, String(updated));
  } catch {
    /* storage full or blocked: the journey still works for this visit */
  }
}
