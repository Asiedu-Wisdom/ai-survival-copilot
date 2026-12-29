// Converts between the app's journey data and the Supabase rows (see supabase/migrations/*_journey.sql).
// Pure: no network. modules/journey/store.ts does the reading and writing.
import type { SavedState } from "../../lib/share.ts";
import { CITY_IDS, type CityId } from "../../lib/cities.ts";
import { isSavedStatus, type ProgressMap, type SavedStatus } from "./engine.ts";
import { IN_FRANCE, type JourneyTemplate } from "./stages.ts";
import type { Housing, Nationality, Profile, Status } from "./timeline.ts";
import { cleanAbout, type About } from "./about.ts";

export interface ProfileRow {
  user_id: string;
  language: "en" | "fr" | null;
  nationality: string | null;
  residence_country: string | null;
  immigration_status: string | null;
  pathway: "exchange" | "independent" | "in_france" | "unsure" | null;
  destination_city: string | null;
  institution: string | null;
  study_start: string | null;
  arrival_date: string | null;
  permit_expiry: string | null;
  housing: string | null;
  has_bank: boolean | null;
  crous_scholarship: boolean | null;
}
export interface JourneyRow {
  user_id: string;
  template_id: string;
  template_version: number;
}
export interface ProgressRow {
  user_id: string;
  task_id: string;
  status: SavedStatus;
  na_reason: string | null;
  note: string | null;
  completed_at: string | null;
}
export interface DocumentRow {
  user_id: string;
  document_id: string;
  status: "needed" | "ready" | "not_needed";
  expires_on: string | null;
}

export interface JourneyRows {
  profile: ProfileRow;
  journey: JourneyRow;
  progress: ProgressRow[];
  documents: DocumentRow[];
}

const HOUSING: readonly Housing[] = ["crous", "private", "homestay", "none"];
const NATIONALITY: readonly Nationality[] = ["eu", "algerian", "ghanaian", "other"];
const STATUS: readonly Status[] = ["vls-ts-student", "student-renewal", "aps", "talent", "other", "other-card"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const oneOf = <T extends string>(list: readonly T[], x: unknown): T | undefined => (list as readonly unknown[]).includes(x) ? (x as T) : undefined;
const date = (x: unknown) => (typeof x === "string" && DATE.test(x.slice(0, 10)) ? x.slice(0, 10) : undefined);

export function profileToRow(userId: string, p: Profile, lang: "en" | "fr", about: About = {}): ProfileRow {
  return {
    user_id: userId,
    language: lang,
    nationality: p.nationality,
    residence_country: about.residenceCountry ?? null,
    immigration_status: p.nationality === "eu" ? null : p.status,
    pathway: about.pathway ?? "in_france",
    destination_city: p.city,
    institution: about.institution ?? null,
    study_start: about.studyStart ?? null,
    arrival_date: p.arrivalDate,
    permit_expiry: p.permitExpiry ?? null,
    housing: p.housing,
    has_bank: p.hasBank,
    crous_scholarship: p.crousScholarship,
  };
}

/** The checklist profile, or null when the row lacks what the in-France journey needs (an arrival date). */
export function rowToProfile(r: Partial<ProfileRow> | null | undefined): Profile | null {
  const arrival = date(r?.arrival_date);
  if (!r || !arrival) return null;
  return {
    arrivalDate: arrival,
    permitExpiry: date(r.permit_expiry),
    nationality: oneOf(NATIONALITY, r.nationality) ?? "other",
    status: oneOf(STATUS, r.immigration_status) ?? "vls-ts-student",
    housing: oneOf(HOUSING, r.housing) ?? "crous",
    city: oneOf<CityId>(CITY_IDS, r.destination_city) ?? "other",
    hasBank: r.has_bank === true,
    crousScholarship: r.crous_scholarship === true,
  };
}

/** The onboarding answers kept in the profile row. ("Guessed" flags stay on the device.) */
export function rowToAbout(r: Partial<ProfileRow> | null | undefined): About {
  if (!r) return {};
  return cleanAbout({ pathway: r.pathway, residenceCountry: r.residence_country, institution: r.institution, studyStart: r.study_start?.slice(0, 10) });
}

export function progressToRows(userId: string, progress: ProgressMap): ProgressRow[] {
  return Object.entries(progress).map(([taskId, p]) => ({
    user_id: userId,
    task_id: taskId,
    status: p.status,
    na_reason: p.naReason ?? null,
    note: p.note ?? null,
    completed_at: p.completedAt ?? null,
  }));
}

/** Rows read from the database. Unknown statuses and oversized values are dropped, so a bad row can't break the page. */
export function rowsToProgress(rows: unknown): ProgressMap {
  const map: ProgressMap = {};
  if (!Array.isArray(rows)) return map;
  for (const r of rows.slice(0, 500)) {
    if (!r || typeof r !== "object") continue;
    const { task_id, status, na_reason, note, completed_at } = r as Record<string, unknown>;
    if (typeof task_id !== "string" || task_id.length > 100 || !isSavedStatus(status)) continue;
    map[task_id] = {
      status,
      ...(typeof na_reason === "string" && na_reason ? { naReason: na_reason.slice(0, 200) } : {}),
      ...(typeof note === "string" && note ? { note: note.slice(0, 1000) } : {}),
      ...(typeof completed_at === "string" ? { completedAt: completed_at } : {}),
    };
  }
  return map;
}

/** Status of each task from a V1/V2 share-link state. Done wins over the other lists if an id is in several. */
export function progressFromSaved(s: SavedState): ProgressMap {
  const map: ProgressMap = {};
  for (const id of s.notApplicable ?? []) map[id] = { status: "not_applicable" };
  for (const id of s.inProgress ?? []) map[id] = { status: "in_progress" };
  for (const id of s.done) map[id] = { status: "done" };
  return map;
}

/**
 * V1 ticked documents per task ("<taskId>:<docId>": true). V2 tracks each document once,
 * so a document ticked under any task is ready.
 */
export function docsFromV1(docs: Record<string, boolean>): string[] {
  const ready = new Set<string>();
  for (const [key, on] of Object.entries(docs)) {
    const docId = key.split(":")[1];
    if (on === true && docId && docId.length <= 100) ready.add(docId);
  }
  return [...ready].sort();
}

/**
 * Everything a V1 user's saved checklist becomes in V2. Insert these with "ignore duplicates",
 * so running the migration twice, or after the student has made V2 changes, never overwrites anything.
 */
export function v1ToRows(userId: string, saved: SavedState, docs: Record<string, boolean>, template: JourneyTemplate = IN_FRANCE): JourneyRows {
  return {
    profile: profileToRow(userId, saved.profile, saved.lang),
    journey: { user_id: userId, template_id: template.id, template_version: template.version },
    progress: progressToRows(userId, progressFromSaved(saved)),
    documents: docsFromV1(docs).map((id) => ({ user_id: userId, document_id: id, status: "ready", expires_on: null })),
  };
}
