import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTimeline, type Profile } from "../modules/journey/timeline.ts";
import { buildJourney, nextTask, overallProgress, progressFromDone, upcoming } from "../modules/journey/engine.ts";
import { IN_FRANCE, STAGE_IDS, STAGE_LABELS, TEMPLATE_HISTORY, TEMPLATES } from "../modules/journey/stages.ts";
import { docsFromV1, progressFromSaved, rowToProfile, rowsToProgress, profileToRow, v1ToRows } from "../modules/journey/rows.ts";
import { decodeState, encodeState, type SavedState } from "../lib/share.ts";
import { CITY_IDS } from "../lib/cities.ts";

const base: Profile = {
  city: "lille",
  nationality: "other",
  status: "vls-ts-student",
  housing: "crous",
  hasBank: false,
  arrivalDate: "2026-09-01",
  crousScholarship: false,
};

/** Every profile the checklist form can produce (one city is enough: cities change text, not tasks). */
function allProfiles(): Profile[] {
  const out: Profile[] = [];
  for (const nationality of ["eu", "algerian", "ghanaian", "other"] as const)
    for (const status of ["vls-ts-student", "student-renewal", "aps", "talent", "other", "other-card"] as const)
      for (const housing of ["crous", "private", "homestay", "none"] as const)
        for (const hasBank of [false, true])
          for (const crousScholarship of [false, true])
            out.push({ ...base, nationality, status, housing, hasBank, crousScholarship });
  return out;
}

// --- Parity with V1 ------------------------------------------------------------

test("the journey has exactly the V1 tasks, dates and dependencies for every profile", () => {
  for (const p of allProfiles()) {
    const v1 = buildTimeline(p);
    const j = buildJourney(p);
    assert.deepEqual(j.tasks.map((t) => t.id), v1.map((t) => t.id));
    for (const [i, t] of j.tasks.entries()) {
      assert.equal(t.due, v1[i].due);
      assert.equal(t.hardDeadline, v1[i].hardDeadline);
      assert.deepEqual(t.dependencies, v1[i].dependencies);
    }
  }
});

test("every task the engine can produce has a stage, and that stage is in the template", () => {
  const seen = new Set<string>();
  for (const p of allProfiles()) for (const t of buildTimeline(p)) seen.add(t.id);
  for (const id of seen) {
    const stage = IN_FRANCE.taskStage[id];
    assert.ok(stage, `task "${id}" has no stage`);
    assert.ok(IN_FRANCE.stages.includes(stage), `task "${id}" is in stage "${stage}", which the template doesn't show`);
  }
  // And no stale entries: every mapped id can actually be produced.
  for (const id of Object.keys(IN_FRANCE.taskStage)) assert.ok(seen.has(id), `"${id}" is mapped but never produced`);
});

test("task ids from every earlier template version still exist or are retired", () => {
  for (const [id, versions] of Object.entries(TEMPLATE_HISTORY)) {
    const current = TEMPLATES[id];
    assert.ok(current, `no current template "${id}"`);
    assert.equal(versions.at(-1)?.version, current.version, `TEMPLATE_HISTORY["${id}"] must end with the current version`);
    const live = new Set([...Object.keys(current.taskStage), ...current.retiredTaskIds]);
    for (const v of versions) for (const t of v.taskIds) assert.ok(live.has(t), `"${t}" (v${v.version}) was removed without being listed in retiredTaskIds`);
    const retiredAndLive = current.retiredTaskIds.filter((t) => t in current.taskStage);
    assert.deepEqual(retiredAndLive, [], "a retired id must never be reused");
  }
});

test("every stage has an English and French label", () => {
  for (const id of STAGE_IDS) {
    assert.ok(STAGE_LABELS[id].en.trim() && STAGE_LABELS[id].fr.trim(), id);
  }
});

// --- Statuses, blocked and progress ---------------------------------------------

test("a task is blocked while a prerequisite is open, and the reason lists it", () => {
  const j = buildJourney(base);
  const caf = j.tasks.find((t) => t.id === "caf")!;
  assert.equal(caf.status, "blocked");
  assert.deepEqual(caf.blockedBy, ["bank", "visa-validation"], "nothing is done yet, so every prerequisite is open");
  const unblocked = buildJourney(base, progressFromDone(["bank", "visa-validation"])).tasks.find((t) => t.id === "caf")!;
  assert.equal(unblocked.status, "not_started");
  assert.deepEqual(unblocked.blockedBy, []);
});

test("a prerequisite marked not applicable no longer blocks", () => {
  const j = buildJourney(base, { bank: { status: "not_applicable", naReason: "I already have one" }, "visa-validation": { status: "done" } });
  assert.equal(j.tasks.find((t) => t.id === "caf")!.status, "not_started");
});

test("a started task whose prerequisite is open shows as blocked but keeps its saved status", () => {
  const caf = buildJourney(base, { caf: { status: "in_progress" } }).tasks.find((t) => t.id === "caf")!;
  assert.equal(caf.status, "blocked");
  assert.equal(caf.savedStatus, "in_progress");
});

test("a done task is never shown as blocked", () => {
  const caf = buildJourney(base, { caf: { status: "done" } }).tasks.find((t) => t.id === "caf")!;
  assert.equal(caf.status, "done");
});

test("progress is computed per stage; not applicable tasks don't count", () => {
  const j0 = buildJourney(base);
  const settle0 = j0.stages.find((s) => s.id === "settle-in")!;
  assert.equal(settle0.done, 0);
  assert.equal(settle0.percent, 0);

  const j = buildJourney(base, { bank: { status: "done" }, cvec: { status: "done" }, health: { status: "not_applicable" } });
  const settle = j.stages.find((s) => s.id === "settle-in")!;
  const counted = settle.tasks.filter((t) => t.id !== "health").length;
  assert.equal(settle.total, counted);
  assert.equal(settle.done, 2);
  assert.equal(settle.percent, Math.round((2 / counted) * 100));
  const all = overallProgress(j);
  assert.equal(all.done, 2);
  assert.equal(all.total, j.tasks.length - 1);
});

test("an empty stage has no percentage rather than 0% or 100%", () => {
  // A newcomer has nothing in "This year in France": that stage is for settled students.
  const j = buildJourney({ ...base, nationality: "eu", housing: "homestay", hasBank: true });
  const thisYear = j.stages.find((s) => s.id === "this-year")!;
  assert.equal(thisYear.tasks.length, 0);
  assert.equal(thisYear.percent, null);
});

test("progress for tasks the profile no longer has is kept as archived, not lost", () => {
  const j = buildJourney({ ...base, hasBank: true }, { bank: { status: "done" }, cvec: { status: "done" } });
  assert.deepEqual(j.archived, ["bank"]);
  assert.ok(!j.tasks.some((t) => t.id === "bank"));
  // Switching back brings the progress back.
  assert.equal(buildJourney(base, { bank: { status: "done" } }).tasks.find((t) => t.id === "bank")!.status, "done");
});

test("next task skips finished and blocked tasks", () => {
  const done = buildJourney(base).tasks.filter((t) => t.status !== "blocked").map((t) => t.id);
  const first = nextTask(buildJourney(base))!;
  assert.equal(first.id, done[0]);
  const after = nextTask(buildJourney(base, progressFromDone([first.id])))!;
  assert.notEqual(after.id, first.id);
  assert.notEqual(after.status, "blocked");
});

test("upcoming lists open tasks due soon or with a deadline soon, plus overdue ones", () => {
  const j = buildJourney(base, progressFromDone(["phone"]));
  const soon = upcoming(j, "2026-09-01", 7).map((t) => t.id);
  assert.ok(soon.includes("visa-validation"));
  assert.ok(!soon.includes("phone"), "done tasks are not upcoming");
  assert.ok(!soon.includes("renewal"), "renewal is months away");
  const later = upcoming(j, "2026-12-15", 0).map((t) => t.id);
  assert.ok(later.includes("visa-validation"), "overdue tasks stay listed");
});

// --- Share link v4 -----------------------------------------------------------------

const saved: SavedState = { profile: { ...base, permitExpiry: "2027-08-31" }, done: ["phone", "cvec"], lang: "fr" };

test("links with only ticked tasks are still written as v3, so older app versions can read them", () => {
  const raw = encodeState(saved);
  const json = JSON.parse(Buffer.from(raw.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
  assert.equal(json[0], 3);
  assert.deepEqual(decodeState(raw), saved);
});

test("v4 links carry in-progress and not-applicable tasks and round-trip", () => {
  const v4: SavedState = { ...saved, inProgress: ["bank"], notApplicable: ["transport"] };
  const raw = encodeState(v4);
  const json = JSON.parse(Buffer.from(raw.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
  assert.equal(json[0], 4);
  assert.deepEqual(decodeState(raw), v4);
});

test("a v3 link converts to the same progress in V2", () => {
  const p = progressFromSaved(decodeState(encodeState(saved))!);
  assert.deepEqual(p, { phone: { status: "done" }, cvec: { status: "done" } });
  const j = buildJourney(saved.profile, p);
  assert.equal(j.tasks.filter((t) => t.status === "done").length, 2);
});

test("done wins if a broken link lists a task twice", () => {
  assert.deepEqual(progressFromSaved({ ...saved, done: ["bank"], inProgress: ["bank"], notApplicable: ["bank"] }), { bank: { status: "done" } });
});

// --- V1 checklists row -> V2 rows ---------------------------------------------------

test("a V1 checklists row becomes a profile, done progress and ready documents", () => {
  const rows = v1ToRows("u1", saved, { "visa-validation:address": true, "bank:address": true, "cvec:card": true, "bank:rib": false });
  assert.equal(rows.profile.user_id, "u1");
  assert.equal(rows.profile.pathway, "in_france");
  assert.equal(rows.profile.language, "fr");
  assert.equal(rows.profile.permit_expiry, "2027-08-31");
  assert.deepEqual(rows.journey, { user_id: "u1", template_id: "in-france", template_version: 2 });
  assert.deepEqual(rows.progress.map((r) => [r.task_id, r.status]), [["phone", "done"], ["cvec", "done"]]);
  assert.deepEqual(rows.documents.map((d) => d.document_id), ["address", "card"]);
  assert.ok(rows.documents.every((d) => d.status === "ready" && d.user_id === "u1"));
});

test("the profile survives a trip through the database row for every form answer", () => {
  for (const p of allProfiles()) {
    for (const city of [CITY_IDS[0], "other" as const]) {
      const profile = { ...p, city, permitExpiry: "2027-06-30" };
      const back = rowToProfile(profileToRow("u", profile, "en"))!;
      // EU citizens have no immigration status; V1 ignores it for them, so compare what V1 uses.
      if (profile.nationality === "eu") back.status = profile.status;
      assert.deepEqual(back, profile);
    }
  }
});

test("a profile row without an arrival date can't build the in-France journey", () => {
  assert.equal(rowToProfile({ arrival_date: null }), null);
  assert.equal(rowToProfile(null), null);
});

test("bad progress rows from the database are dropped, not trusted", () => {
  const p = rowsToProgress([
    { task_id: "bank", status: "done", completed_at: "2026-09-10T10:00:00Z" },
    { task_id: "cvec", status: "blocked" },
    { task_id: "x".repeat(101), status: "done" },
    { task_id: "caf", status: "not_applicable", na_reason: "No rent" },
    null,
    "nonsense",
  ]);
  assert.deepEqual(p, { bank: { status: "done", completedAt: "2026-09-10T10:00:00Z" }, caf: { status: "not_applicable", naReason: "No rent" } });
  assert.deepEqual(rowsToProgress(null), {});
});

test("documents ticked under several tasks are counted once", () => {
  assert.deepEqual(docsFromV1({ "a:passport": true, "b:passport": true, broken: true }), ["passport"]);
});
