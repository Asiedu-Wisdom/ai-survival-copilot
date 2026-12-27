import { test } from "node:test";
import assert from "node:assert/strict";
import type { Journey, JourneyTask } from "../modules/journey/engine.ts";
import { buildJourney } from "../modules/journey/engine.ts";
import { lateness } from "../modules/journey/lateness.ts";
import { badge, daysUntil, pruneRead, reminders } from "../modules/journey/reminders.ts";
import type { Profile } from "../modules/journey/timeline.ts";

const TODAY = "2027-01-10";
const task = (id: string, over: Partial<JourneyTask> = {}): JourneyTask =>
  ({ id, due: "2027-03-01", title: { en: id, fr: id }, detail: { en: "", fr: "" }, link: "", dependencies: [], documents: [], stage: "arrival", status: "not_started", savedStatus: "not_started", blockedBy: [], ...over }) as JourneyTask;
const journey = (tasks: JourneyTask[]): Journey => ({ templateId: "t", templateVersion: 1, stages: [], tasks, archived: [] });
const profile: Profile = { city: "lille", nationality: "other", status: "vls-ts-student", housing: "crous", hasBank: true, arrivalDate: "2026-09-01", crousScholarship: false };

test("priority: legal deadline passed, deadline within 30 days, recommended date passed, within 7 days", () => {
  const list = reminders(journey([
    task("soon", { due: "2027-01-15" }),
    task("late", { due: "2027-01-05" }),
    task("dl-soon", { hardDeadline: "2027-02-01" }),
    task("dl-passed", { hardDeadline: "2027-01-01", due: "2026-12-01" }),
    task("far", { due: "2027-02-01" }),
  ]), profile, TODAY);
  assert.deepEqual(list.map((r) => [r.task?.id, r.reason]), [
    ["dl-passed", "deadline-passed"],
    ["dl-soon", "deadline-soon"],
    ["late", "late"],
    ["soon", "soon"],
  ]);
});

test("one reminder per step, the most serious; done and not-applicable steps are skipped", () => {
  const list = reminders(journey([
    task("both", { due: "2027-01-01", hardDeadline: "2027-01-20" }),
    task("done", { due: "2027-01-01", savedStatus: "done", status: "done" }),
    task("na", { hardDeadline: "2027-01-01", savedStatus: "not_applicable", status: "not_applicable" }),
  ]), profile, TODAY);
  assert.deepEqual(list.map((r) => r.id), ["both:deadline-soon:2027-01-20"]);
});

test("steps waiting on another step get legal-deadline reminders only", () => {
  const list = reminders(journey([
    task("wait-deadline", { status: "blocked", hardDeadline: "2027-01-25" }),
    task("wait-late", { status: "blocked", due: "2027-01-01" }),
  ]), profile, TODAY);
  assert.deepEqual(list.map((r) => r.task?.id), ["wait-deadline"]);
});

test("deadline exactly 30 days away counts; 31 doesn't", () => {
  assert.equal(daysUntil("2027-02-09", TODAY), 30);
  assert.equal(reminders(journey([task("a", { hardDeadline: "2027-02-09" })]), profile, TODAY).length, 1);
  assert.equal(reminders(journey([task("a", { hardDeadline: "2027-02-10" })]), profile, TODAY).length, 0);
});

test("permit ending within 90 days links to the renewal step, otherwise to Ask", () => {
  const ending = { ...profile, permitExpiry: "2027-03-01" };
  const withRenewal = reminders(journey([task("renewal")]), ending, TODAY);
  assert.deepEqual(withRenewal.map((r) => [r.reason, r.href]), [["permit-ends", "/journey/task/renewal"]]);
  const without = reminders(journey([]), ending, TODAY);
  assert.deepEqual(without.map((r) => [r.reason, r.href]), [["permit-ends", "/ask"]]);
  assert.equal(reminders(journey([]), { ...profile, permitExpiry: "2027-06-01" }, TODAY).length, 0); // > 90 days
  assert.equal(reminders(journey([task("renewal", { savedStatus: "done", status: "done" })]), ending, TODAY).length, 0);
  assert.equal(reminders(journey([]), { ...ending, nationality: "eu" }, TODAY).length, 0);
});

test("works on a real journey without throwing, and ids are unique", () => {
  const j = buildJourney({ ...profile, permitExpiry: "2027-02-01" });
  const list = reminders(j, { ...profile, permitExpiry: "2027-02-01" }, TODAY);
  assert.ok(list.length > 0);
  assert.equal(new Set(list.map((r) => r.id)).size, list.length);
});

test("read ids that no longer apply are dropped; the badge caps at 9+", () => {
  const list = reminders(journey([task("a", { due: "2027-01-01" })]), profile, TODAY);
  assert.deepEqual(pruneRead(["a:late:2027-01-01", "gone:late:2026-01-01"], list), ["a:late:2027-01-01"]);
  assert.equal(badge(0), "");
  assert.equal(badge(3), "3");
  assert.equal(badge(9), "9");
  assert.equal(badge(10), "9+");
});

test("lateness lives in a plain module", () => {
  assert.equal(lateness(task("x", { hardDeadline: "2027-01-01" }), TODAY), "deadline");
  assert.equal(lateness(task("x", { due: "2027-01-01" }), TODAY), "late");
  assert.equal(lateness(task("x", { due: "2027-01-01", savedStatus: "done" }), TODAY), null);
});
