// Reads and writes a signed-in student's journey in Supabase. Row-level security limits every query
// to the student's own rows; user_id is still sent so inserts pass the policy check.
import type { SupabaseClient } from "@supabase/supabase-js";
import { decodeState } from "../../lib/share.ts";
import { cleanDocs } from "../../lib/checklistSync.ts";
import type { TaskProgress } from "./engine.ts";
import { progressToRows, rowsToProgress, v1ToRows, type ProfileRow } from "./rows.ts";

export type StoreResult<T> = { ok: true; data: T } | { ok: false; error: string };

const fail = (e: { message?: string } | null | undefined): { ok: false; error: string } => ({ ok: false, error: e?.message ?? "unknown error" });

export interface LoadedJourney {
  profile: Partial<ProfileRow> | null;
  templateId: string | null;
  templateVersion: number | null;
  progress: ReturnType<typeof rowsToProgress>;
  readyDocuments: string[];
}

export async function loadJourney(db: SupabaseClient, userId: string): Promise<StoreResult<LoadedJourney>> {
  const [profile, journey, progress, documents] = await Promise.all([
    db.from("student_profiles").select("*").eq("user_id", userId).maybeSingle(),
    db.from("student_journeys").select("template_id, template_version").eq("user_id", userId).maybeSingle(),
    db.from("student_task_progress").select("task_id, status, na_reason, note, completed_at").eq("user_id", userId),
    db.from("student_documents").select("document_id, status").eq("user_id", userId),
  ]);
  const err = profile.error ?? journey.error ?? progress.error ?? documents.error;
  if (err) return fail(err);
  return {
    ok: true,
    data: {
      profile: profile.data,
      templateId: journey.data?.template_id ?? null,
      templateVersion: journey.data?.template_version ?? null,
      progress: rowsToProgress(progress.data),
      readyDocuments: (documents.data ?? []).filter((d) => d.status === "ready").map((d) => String(d.document_id)),
    },
  };
}

/**
 * Copies a signed-in student's V1 checklist (the `checklists` row) into the V2 tables, once.
 * - Already migrated (a journey row exists): does nothing.
 * - No V1 row, or one that can't be read: does nothing.
 * - Otherwise inserts profile, progress and documents, skipping any row that already exists,
 *   then the journey row last, which marks the migration as finished. If it stops halfway,
 *   the next call finishes it. The V1 row is not changed or deleted.
 */
export async function migrateFromV1(db: SupabaseClient, userId: string): Promise<StoreResult<"migrated" | "already" | "nothing">> {
  const existing = await db.from("student_journeys").select("user_id").eq("user_id", userId).maybeSingle();
  if (existing.error) return fail(existing.error);
  if (existing.data) return { ok: true, data: "already" };

  const v1 = await db.from("checklists").select("state, docs").eq("user_id", userId).maybeSingle();
  if (v1.error) return fail(v1.error);
  const saved = decodeState(v1.data?.state);
  if (!saved) return { ok: true, data: "nothing" };

  const rows = v1ToRows(userId, saved, cleanDocs(v1.data?.docs));
  const keep = { ignoreDuplicates: true } as const;
  const steps = [
    () => db.from("student_profiles").upsert(rows.profile, { onConflict: "user_id", ...keep }),
    () => (rows.progress.length ? db.from("student_task_progress").upsert(rows.progress, { onConflict: "user_id,task_id", ...keep }) : null),
    () => (rows.documents.length ? db.from("student_documents").upsert(rows.documents, { onConflict: "user_id,document_id", ...keep }) : null),
    () => db.from("student_journeys").upsert(rows.journey, { onConflict: "user_id", ...keep }),
  ];
  for (const step of steps) {
    const res = await step();
    if (res?.error) return fail(res.error);
  }
  return { ok: true, data: "migrated" };
}

export async function saveTaskProgress(db: SupabaseClient, userId: string, taskId: string, progress: TaskProgress): Promise<StoreResult<null>> {
  const [row] = progressToRows(userId, { [taskId]: progress });
  const { error } = await db.from("student_task_progress").upsert(row, { onConflict: "user_id,task_id" });
  return error ? fail(error) : { ok: true, data: null };
}

export async function saveProfile(db: SupabaseClient, row: ProfileRow): Promise<StoreResult<null>> {
  const { error } = await db.from("student_profiles").upsert(row, { onConflict: "user_id" });
  return error ? fail(error) : { ok: true, data: null };
}

export async function setDocumentStatus(db: SupabaseClient, userId: string, documentId: string, status: "needed" | "ready" | "not_needed"): Promise<StoreResult<null>> {
  const { error } = await db.from("student_documents").upsert({ user_id: userId, document_id: documentId, status }, { onConflict: "user_id,document_id" });
  return error ? fail(error) : { ok: true, data: null };
}
