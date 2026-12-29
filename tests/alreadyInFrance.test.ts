// Students who already live in France: settled permits, "what have you already done?", yearly
// steps (CVEC, tax declaration), insurance, and "when you can" instead of old dates.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTimeline, taxYear, type Nationality, type Profile, type Status } from "../modules/journey/timeline.ts";
import { buildJourney } from "../modules/journey/engine.ts";
import { isSettled } from "../modules/journey/about.ts";
import { NOT_ASKED, alreadyList, withTicks } from "../modules/journey/already.ts";
import { lateness, notOpenYet } from "../modules/journey/lateness.ts";
import { reminders } from "../modules/journey/reminders.ts";
import { profileToRow, rowToProfile } from "../modules/journey/rows.ts";
import { TEMPLATE_HISTORY } from "../modules/journey/stages.ts";
import { decodeState, encodeState } from "../lib/share.ts";

const base: Profile = { city: "lille", nationality: "other", status: "vls-ts-student", housing: "crous", hasBank: false, arrivalDate: "2026-09-01", crousScholarship: false };
const NON_EU: Nationality[] = ["algerian", "ghanaian", "other"];
const ALL_STATUSES: Status[] = ["vls-ts-student", "student-renewal", "aps", "talent", "other", "other-card"];
const HOUSING = ["crous", "private", "homestay", "none"] as const;
const ids = (p: Partial<Profile>, today?: string) => buildTimeline({ ...base, ...p }, today).map((t) => t.id);
const task = (p: Partial<Profile>, id: string, today?: string) => buildTimeline({ ...base, ...p }, today).find((t) => t.id === id);
const b64 = (a: unknown) => Buffer.from(JSON.stringify(a)).toString("base64url");

function* profiles(statuses: Status[] = ALL_STATUSES, nationalities: Nationality[] = ["eu", ...NON_EU]) {
  for (const nationality of nationalities)
    for (const status of statuses)
      for (const housing of HOUSING)
        for (const hasBank of [false, true])
          for (const crousScholarship of [false, true]) yield { ...base, nationality, status, housing, hasBank, crousScholarship };
}

// --- Part 1: permits ---------------------------------------------------------------

test("card holders never get newcomer steps, whatever their nationality (EU aside)", () => {
  for (const p of profiles(["other-card", "student-renewal"], NON_EU)) {
    const list = buildTimeline(p).map((t) => t.id);
    for (const id of ["phone", "transport", "visa-validation", "health", "carte-vitale"]) assert.ok(!list.includes(id), `${p.nationality}/${p.status}: ${id}`);
  }
});

test("another card: CVEC and a renewal step with no legal deadline, but no 964-hour step", () => {
  const list = ids({ status: "other-card" });
  assert.ok(list.includes("cvec"));
  assert.ok(!list.includes("work"));
  const renewal = task({ status: "other-card", permitExpiry: "2027-10-31" }, "renewal")!;
  assert.equal(renewal.due, "2027-06-30");
  assert.equal(renewal.hardDeadline, undefined);
  assert.deepEqual(renewal.documents.map((d) => d.id), ["passport", "current-permit", "photo", "address"]);
  assert.match(renewal.detail.en, /service-public/);
});

test("a first-year VLS-TS student still gets visa validation with its 3-month deadline", () => {
  const t = task({}, "visa-validation")!;
  assert.equal(t.hardDeadline, "2026-12-01");
  assert.ok(ids({}).includes("phone"));
});

test("another long-stay visa: the visa-validation step says when to request a card instead", () => {
  assert.match(task({ status: "other" }, "visa-validation")!.detail.en, /carte de séjour à solliciter.*F16162/);
  assert.match(task({ status: "other" }, "visa-validation")!.detail.fr, /carte de séjour à solliciter.*F16162/);
  assert.doesNotMatch(task({}, "visa-validation")!.detail.en, /solliciter/);
});

test("a student card holder's work step doesn't talk about validating a visa", () => {
  assert.doesNotMatch(task({ status: "student-renewal" }, "work")!.detail.en, /visa/i);
  assert.match(task({}, "work")!.detail.en, /visa is validated/);
});

test("another card is settled and gets the scholarship question", () => {
  assert.equal(isSettled({ ...base, status: "other-card" }), true);
  assert.equal(isSettled({ ...base, nationality: "eu", status: "other-card" }), false);
});

test("another card survives a share link and a database row; old links keep their status", () => {
  const s = { profile: { ...base, status: "other-card" as const }, done: [], lang: "en" as const };
  assert.equal(decodeState(encodeState(s))?.profile.status, "other-card");
  assert.equal(rowToProfile(profileToRow("u", s.profile, "en"))?.status, "other-card");
  // v3 links made before other-card existed: status is the index in the old list.
  const old = ["vls-ts-student", "student-renewal", "aps", "talent", "other"];
  old.forEach((status, i) => assert.equal(decodeState(b64([3, "2026-09-01", "", 0, 0, 2, i, 0, [], "en"]))?.profile.status, status));
});

test("settled with no permit end date: the estimated date has no legal deadline and asks for the date", () => {
  for (const status of ["student-renewal", "other-card"] as const) {
    const t = task({ status }, "renewal")!;
    assert.equal(t.hardDeadline, undefined, status);
    assert.match(t.detail.en, /Profile/);
    assert.match(t.detail.fr, /Profil/);
  }
  assert.equal(task({ status: "aps" }, "aps-change-status")!.hardDeadline, undefined);
  // With the date, the legal deadline is back.
  assert.equal(task({ status: "student-renewal", permitExpiry: "2027-08-31" }, "renewal")!.hardDeadline, "2027-06-30");
  // A first-year student without a date keeps today's rule.
  assert.ok(task({}, "renewal")!.hardDeadline);
});

// --- Part 3: stages --------------------------------------------------------------------

test("settled students have no step in 'arrival' or 'settle-in': they go to 'this-year'", () => {
  for (const p of profiles(["student-renewal", "aps", "other-card"], NON_EU)) {
    const j = buildJourney(p);
    for (const s of ["arrival", "settle-in"]) assert.equal(j.stages.find((x) => x.id === s)!.tasks.length, 0, `${p.status}: ${s}`);
  }
  const j = buildJourney({ ...base, status: "other-card" });
  assert.ok(j.tasks.find((t) => t.id === "cvec")!.stage === "this-year");
  // Everyone else keeps the usual stages.
  assert.equal(buildJourney(base).tasks.find((t) => t.id === "cvec")!.stage, "settle-in");
  assert.equal(buildJourney(base).stages.find((s) => s.id === "this-year")!.tasks.length, 0);
});

test("the version 1 task list is kept as it was", () => {
  const v1 = TEMPLATE_HISTORY["in-france"][0];
  assert.equal(v1.version, 1);
  assert.equal(v1.taskIds.length, 14);
  assert.ok(!v1.taskIds.includes("tax-return"));
});

// --- Part 4: "when you can" -----------------------------------------------------------

test("a step with no legal deadline 31 days late: 'when you can', no bell; a missed deadline still counts", () => {
  const p = { ...base, arrivalDate: "2026-05-29" }; // 7 months before 29 December 2026
  const today = "2026-12-29";
  const j = buildJourney(p, {}, today);
  const phone = j.tasks.find((t) => t.id === "phone")!;
  const visa = j.tasks.find((t) => t.id === "visa-validation")!;
  assert.equal(lateness(phone, today), "anytime");
  assert.equal(lateness(visa, today), "deadline");
  const bell = reminders(j, p, today);
  assert.ok(!bell.some((r) => r.task?.id === "phone"));
  assert.ok(bell.some((r) => r.task?.id === "visa-validation" && r.reason === "deadline-passed"));
  // 30 days late is still "late".
  assert.equal(lateness({ savedStatus: "not_started", due: "2026-11-29" }, today), "late");
  assert.equal(lateness({ savedStatus: "not_started", due: "2026-11-28" }, today), "anytime");
});

// --- Part 5: insurance ------------------------------------------------------------------

test("home insurance for Crous and private rentals only; civil liability for every student, never APS", () => {
  for (const p of profiles()) {
    const list = buildTimeline(p).map((t) => t.id);
    assert.equal(list.includes("home-insurance"), p.housing === "crous" || p.housing === "private", `${p.housing}`);
    const student = p.nationality === "eu" || ["vls-ts-student", "student-renewal", "other-card"].includes(p.status);
    assert.equal(list.includes("civil-liability"), student, `${p.nationality}/${p.status}`);
    if (p.nationality !== "eu" && p.status === "aps") assert.ok(!list.includes("civil-liability"));
  }
  assert.equal(task({}, "home-insurance")!.due, "2026-09-01");
  assert.equal(task({ status: "other-card" }, "home-insurance")!.due, "2026-09-08");
  assert.equal(task({}, "civil-liability")!.due, "2026-09-15");
});

test("the housing step names places to look and Visale", () => {
  const t = task({ housing: "none" }, "housing")!;
  for (const word of ["Studapart", "Lokaviz", "Visale", "Crous"]) assert.match(t.detail.en, new RegExp(word));
});

// --- Part 5b: CVEC every year -------------------------------------------------------------

test("a CVEC tick from September 2026 counts until 30 June 2027, not from 1 July", () => {
  const progress = { cvec: { status: "done" as const, completedAt: "2026-09-10T10:00:00Z" } };
  assert.equal(buildJourney(base, progress, "2027-06-30").tasks.find((t) => t.id === "cvec")!.savedStatus, "done");
  const july = buildJourney(base, progress, "2027-07-01").tasks.find((t) => t.id === "cvec")!;
  assert.equal(july.savedStatus, "not_started");
  assert.equal(july.due, "2027-09-01");
});

test("a CVEC tick from May or June 2027 counts for 2027-2028; one with no time always counts", () => {
  for (const at of ["2027-05-01T08:00:00Z", "2027-06-20T08:00:00Z"]) {
    assert.equal(buildJourney(base, { cvec: { status: "done", completedAt: at } }, "2027-09-15").tasks.find((t) => t.id === "cvec")!.savedStatus, "done", at);
  }
  assert.equal(buildJourney(base, { cvec: { status: "done" } }, "2030-09-15").tasks.find((t) => t.id === "cvec")!.savedStatus, "done");
});

test("the CVEC title names the amount and the year", () => {
  assert.match(task({}, "cvec")!.title.en, /105 € for 2026-2027/);
  assert.match(task({ crousScholarship: true }, "cvec")!.title.en, /exemption/);
});

// --- Part 5c: tax declaration --------------------------------------------------------------

test("every profile gets the tax declaration", () => {
  for (const p of profiles()) assert.ok(buildTimeline(p).some((t) => t.id === "tax-return"), `${p.nationality}/${p.status}`);
});

test("tax declaration dates: the spring after arrival, and from July the next spring", () => {
  assert.equal(task({}, "tax-return", "2026-12-29")!.due, "2027-04-15");
  assert.equal(task({}, "tax-return", "2027-05-10")!.due, "2027-04-15");
  assert.equal(task({ arrivalDate: "2027-01-15" }, "tax-return")!.due, "2028-04-15");
  assert.equal(task({ arrivalDate: "2027-01-15" }, "tax-return", "2027-05-10")!.due, "2028-04-15");
  assert.equal(task({ status: "student-renewal", arrivalDate: "2026-12-29" }, "tax-return", "2026-12-29")!.due, "2027-04-15");
  assert.equal(taxYear({ ...base, status: "other-card" }, "2027-07-01"), 2028);
});

test("tax: no published dates means no legal deadline; 2026 uses the paper date", () => {
  const later = task({}, "tax-return", "2026-12-29")!;
  assert.equal(later.hardDeadline, undefined);
  assert.match(later.detail.en, /Exact dates are published each spring/);
  const y2026 = task({ status: "student-renewal" }, "tax-return", "2026-03-01")!;
  assert.equal(y2026.due, "2026-04-15");
  assert.equal(y2026.hardDeadline, "2026-05-19");
  assert.match(y2026.detail.en, /4 June 2026 \(55 and above/);
});

test("tax: a tick from May 2027 counts in June 2027 and not in July 2027", () => {
  const progress = { "tax-return": { status: "done" as const, completedAt: "2027-05-10T09:00:00Z" } };
  assert.equal(buildJourney(base, progress, "2027-06-15").tasks.find((t) => t.id === "tax-return")!.savedStatus, "done");
  assert.equal(buildJourney(base, progress, "2027-07-01").tasks.find((t) => t.id === "tax-return")!.savedStatus, "not_started");
});

test("tax: before 1 April it is waiting and can't be ticked; a tick made before opening doesn't count", () => {
  const march = buildJourney(base, {}, "2027-03-31").tasks.find((t) => t.id === "tax-return")!;
  assert.equal(march.status, "blocked");
  assert.ok(notOpenYet(march));
  const april = buildJourney(base, {}, "2027-04-01").tasks.find((t) => t.id === "tax-return")!;
  assert.equal(april.status, "not_started");
  assert.ok(!notOpenYet(april));
  const early = buildJourney(base, { "tax-return": { status: "done", completedAt: "2027-03-20T09:00:00Z" } }, "2027-04-10").tasks.find((t) => t.id === "tax-return")!;
  assert.equal(early.savedStatus, "not_started");
});

test("tax stays 'overdue' after its date instead of becoming 'when you can'", () => {
  const t = buildJourney(base, {}, "2027-06-20").tasks.find((x) => x.id === "tax-return")!;
  assert.equal(lateness(t, "2027-06-20"), "late");
});

// --- Part 2: what have you already done? ----------------------------------------------------

test("the 'already done' list leaves out housing, renewal, change of status and steps not open yet", () => {
  const today = "2026-12-29";
  for (const p of profiles()) {
    const list = alreadyList(p, {}, today).map((t) => t.id);
    for (const id of NOT_ASKED) assert.ok(!list.includes(id), id);
    assert.ok(!list.includes("tax-return"), "the tax declaration opens in April");
  }
  assert.ok(alreadyList(base, {}, "2027-04-02").some((t) => t.id === "tax-return"));
});

test("ticks: ticked steps become done, unticked done steps go back to not started, the rest is kept", () => {
  const p = { ...base, status: "other-card" as const, hasBank: true };
  const progress = { cvec: { status: "done" as const, completedAt: "2026-09-10T00:00:00Z", note: "paid" }, caf: { status: "in_progress" as const }, "civil-liability": { status: "not_applicable" as const } };
  const list = alreadyList(p, progress, "2026-12-29");
  const next = withTicks(progress, list, new Set(["home-insurance"]), "2026-12-29T12:00:00Z");
  assert.deepEqual(next["home-insurance"], { status: "done", completedAt: "2026-12-29T12:00:00Z" });
  assert.deepEqual(next.cvec, { status: "not_started", note: "paid" });
  assert.deepEqual(next.caf, { status: "in_progress" });
  assert.deepEqual(next["civil-liability"], { status: "not_applicable" });
  assert.equal(withTicks(progress, list, null, "x"), progress);
});

test("everything ticked for a settled student: nothing overdue, and the tax declaration is next spring", () => {
  const today = "2026-12-29";
  for (const status of ["student-renewal", "other-card"] as const) {
    const p = { ...base, status, hasBank: true, arrivalDate: today };
    const list = alreadyList(p, {}, today);
    const progress = withTicks({}, list, new Set(list.map((t) => t.id)), today + "T10:00:00Z");
    const j = buildJourney(p, progress, today);
    for (const t of j.tasks) assert.ok(lateness(t, today) === null, `${status}: ${t.id} is late`);
    const open = j.tasks.filter((t) => t.savedStatus !== "done").map((t) => t.id);
    assert.deepEqual(open.sort(), ["renewal", "tax-return"], status);
    assert.equal(j.tasks.find((t) => t.id === "tax-return")!.due, "2027-04-15");
  }
});
