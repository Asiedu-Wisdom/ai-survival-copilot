import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeState, type SavedState } from "../lib/share.ts";
import { JOURNEY_KEY, LEGACY_DOCS_KEY, STATE_KEY, UPDATED_KEY, readLocal, toSaved, writeLocal } from "../modules/journey/local.ts";
import { buildJourney } from "../modules/journey/engine.ts";
import { documentList } from "../modules/journey/documents.ts";
import { whyShown } from "../modules/journey/reasons.ts";
import { IN_FRANCE_V1 } from "../modules/journey/stages.ts";
import { buildTimeline, type Profile } from "../modules/journey/timeline.ts";
import { PERSONAL_KEYS } from "../lib/deviceData.ts";

const profile: Profile = { city: "lille", nationality: "ghanaian", status: "vls-ts-student", housing: "crous", hasBank: false, arrivalDate: "2026-09-01", permitExpiry: undefined, crousScholarship: false };
const v1: SavedState = { profile, done: ["phone", "cvec"], lang: "fr" };

function memory(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

test("a V1 guest's device (checklist + document ticks) opens in V2 with the same progress", () => {
  const s = memory({ [STATE_KEY]: encodeState(v1), [LEGACY_DOCS_KEY]: JSON.stringify({ "bank:address": true, "cvec:card": true, "caf:rib": false }), [UPDATED_KEY]: "1700000000000" });
  const local = readLocal(s);
  assert.deepEqual(local.profile, profile);
  assert.deepEqual(local.progress, { phone: { status: "done" }, cvec: { status: "done" } });
  assert.deepEqual(local.docs, { address: "ready", card: "ready" });
  assert.equal(local.lang, "fr");
  assert.equal(local.updated, 1700000000000);
});

test("writing then reading gives back the same journey, notes and documents included", () => {
  const s = memory();
  const data = {
    profile,
    progress: { phone: { status: "done" as const, completedAt: "2026-09-02T10:00:00.000Z" }, bank: { status: "in_progress" as const, note: "RDV jeudi" }, transport: { status: "not_applicable" as const, naReason: "I walk" } },
    docs: { passport: "ready" as const, rib: "not_needed" as const },
  };
  writeLocal(s, data, "en", 42);
  const back = readLocal(s);
  assert.deepEqual({ profile: back.profile, progress: back.progress, docs: back.docs }, data);
  assert.equal(back.updated, 42);
  // The share-link copy older app versions read holds the statuses too.
  assert.ok(s.m.get(STATE_KEY));
});

test("a task ticked by an older cached copy of the app (V1 state only) still counts as done", () => {
  const s = memory();
  writeLocal(s, { profile, progress: { bank: { status: "in_progress", note: "x" } }, docs: {} }, "en", 1);
  s.setItem(STATE_KEY, encodeState({ profile, done: ["bank", "phone"], lang: "en" })); // what the V1 page writes
  const back = readLocal(s);
  assert.deepEqual(back.progress.bank, { status: "done", note: "x" });
  assert.deepEqual(back.progress.phone, { status: "done" });
});

test("a shared link replaces statuses but keeps this device's notes and documents", () => {
  const s = memory();
  writeLocal(s, { profile: { ...profile, city: "paris" }, progress: { bank: { status: "in_progress", note: "my note" }, cvec: { status: "done" } }, docs: { passport: "ready" } }, "en", 1);
  const link: SavedState = { profile, done: ["phone"], lang: "fr" };
  const back = readLocal(s, link);
  assert.deepEqual(back.profile, profile);
  assert.deepEqual(back.progress, { phone: { status: "done" }, bank: { status: "not_started", note: "my note" } });
  assert.deepEqual(back.docs, { passport: "ready" });
});

test("damaged storage never breaks the journey", () => {
  const s = memory({ [STATE_KEY]: "garbage", [JOURNEY_KEY]: "{not json", [LEGACY_DOCS_KEY]: "[1,2" });
  const local = readLocal(s);
  assert.equal(local.profile, null);
  assert.deepEqual(local.progress, {});
  const s2 = memory({ [STATE_KEY]: encodeState(v1), [JOURNEY_KEY]: JSON.stringify({ progress: { bank: { status: "blocked" }, ["x".repeat(200)]: { status: "done" }, cvec: { status: "done", note: 5 } }, docs: { a: "ready", b: "lost" } }) });
  const back = readLocal(s2);
  assert.deepEqual(back.progress, { cvec: { status: "done" }, phone: { status: "done" } });
  assert.deepEqual(back.docs, { a: "ready" });
});

test("without a profile nothing is written", () => {
  const s = memory();
  writeLocal(s, { profile: null, progress: { bank: { status: "done" } }, docs: {} }, "en", 1);
  assert.equal(s.m.size, 0);
});

test("toSaved keeps each status list", () => {
  const saved = toSaved(profile, { a: { status: "done" }, b: { status: "in_progress" }, c: { status: "not_applicable" }, d: { status: "not_started" } }, "en");
  assert.deepEqual([saved.done, saved.inProgress, saved.notApplicable], [["a"], ["b"], ["c"]]);
});

test("the journey's device key is cleared with the student's personal data", () => {
  assert.ok((PERSONAL_KEYS as readonly string[]).includes(JOURNEY_KEY));
});

// --- Document centre -----------------------------------------------------------

test("each document is listed once, with every open step that needs it", () => {
  const j = buildJourney(profile);
  const docs = documentList(j, { passport: "ready" });
  const ids = docs.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  const address = docs.find((d) => d.id === "address")!;
  assert.ok(address.tasks.length > 1, "proof of address is needed by several steps");
  assert.equal(address.status, "needed");
  assert.equal(docs.find((d) => d.id === "passport")?.status, "ready");
});

test("finished or not-applicable steps don't ask for documents", () => {
  const all = documentList(buildJourney(profile), {});
  const after = documentList(buildJourney(profile, { bank: { status: "done" }, "visa-validation": { status: "not_applicable" } }), {});
  for (const d of after) for (const t of d.tasks) assert.ok(t.id !== "bank" && t.id !== "visa-validation");
  assert.ok(after.length <= all.length);
});

// --- Why a task is shown -----------------------------------------------------------

test("every task the template knows has a 'why you see this' in both languages", () => {
  for (const id of Object.keys(IN_FRANCE_V1.taskStage)) {
    const why = whyShown(id, profile);
    assert.ok(why && why.en.trim() && why.fr.trim(), id);
  }
});

test("EU citizens get the EU health reason", () => {
  const eu = { ...profile, nationality: "eu" as const };
  assert.ok(buildTimeline(eu).some((t) => t.id === "health"));
  assert.match(whyShown("health", eu)!.en, /EU/);
});
