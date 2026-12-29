import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTimeline, googleCalendarUrl, isLocked, toICS, type Profile } from "../modules/journey/timeline.ts";
import { decodeState, encodeState } from "../lib/share.ts";

const base: Profile = {
  city: "lille",
  nationality: "other",
  status: "vls-ts-student",
  housing: "crous",
  hasBank: false,
  arrivalDate: "2026-09-01",
  crousScholarship: false,
};
const ids = (p: Partial<Profile>) => buildTimeline({ ...base, ...p }).map((t) => t.id);

test("first-year non-EU student: visa validation with a 3-month hard deadline", () => {
  const t = buildTimeline(base).find((x) => x.id === "visa-validation");
  assert.equal(t?.due, "2026-09-08");
  assert.equal(t?.hardDeadline, "2026-12-01");
});

test("renewal window is 4 to 2 months before expiry", () => {
  const t = buildTimeline({ ...base, permitExpiry: "2027-08-31" }).find((x) => x.id === "renewal");
  assert.equal(t?.due, "2027-04-30");
  assert.equal(t?.hardDeadline, "2027-06-30");
});

test("EU citizens get no visa or titre de séjour tasks", () => {
  const list = ids({ nationality: "eu", status: "aps" });
  for (const id of ["visa-validation", "renewal", "residence-certificate", "aps-change-status", "work", "carte-vitale"]) assert.ok(!list.includes(id), id);
  assert.ok(list.includes("cvec"));
});

test("having a bank account removes the bank task and its dependency", () => {
  const tl = buildTimeline({ ...base, hasBank: true });
  assert.ok(!tl.some((t) => t.id === "bank"));
  assert.deepEqual(tl.find((t) => t.id === "caf")?.dependencies, ["visa-validation"]);
});

test("Algerian first-year students get a residence certificate instead of VLS-TS validation", () => {
  const list = ids({ nationality: "algerian" });
  assert.ok(list.includes("residence-certificate"));
  assert.ok(!list.includes("visa-validation"));
  assert.deepEqual(buildTimeline({ ...base, nationality: "algerian" }).find((t) => t.id === "caf")?.dependencies, ["bank", "residence-certificate"]);
});

test("student renewal skips arrival tasks; APS gets change-of-status, not CVEC", () => {
  const renewal = ids({ status: "student-renewal" });
  assert.ok(renewal.includes("renewal") && renewal.includes("cvec"));
  assert.ok(!renewal.includes("visa-validation") && !renewal.includes("phone"));
  const aps = ids({ status: "aps" });
  assert.ok(aps.includes("aps-change-status"));
  assert.ok(!aps.includes("cvec") && !aps.includes("renewal"));
});

test("dependencies gate tasks until the prerequisites are done", () => {
  const tl = buildTimeline({ ...base, housing: "none" });
  const caf = tl.find((t) => t.id === "caf");
  assert.equal(caf, undefined, "no CAF without housing");
  const bank = tl.find((t) => t.id === "bank")!;
  assert.deepEqual(bank.dependencies, ["housing"]);
  assert.ok(isLocked(bank, []));
  assert.ok(!isLocked(bank, ["housing"]));
  const vitale = tl.find((t) => t.id === "carte-vitale")!;
  assert.ok(isLocked(vitale, ["cvec"]));
});

test("every dependency points to an existing task, in every combination", () => {
  for (const nationality of ["eu", "algerian", "ghanaian", "other"] as const)
    for (const status of ["vls-ts-student", "student-renewal", "aps", "talent", "other", "other-card"] as const)
      for (const housing of ["crous", "private", "homestay", "none"] as const)
        for (const hasBank of [true, false]) {
          const tl = buildTimeline({ ...base, nationality, status, housing, hasBank });
          const all = new Set(tl.map((t) => t.id));
          assert.equal(all.size, tl.length, "unique ids");
          for (const t of tl) for (const d of t.dependencies) assert.ok(all.has(d), `${t.id} -> ${d}`);
        }
});

test("state survives a round trip through the share link, and old links still open", () => {
  const s = { profile: { ...base, housing: "homestay" as const, permitExpiry: "2027-08-31", crousScholarship: true, city: "paris" as const }, done: ["phone", "cvec"], lang: "fr" as const };
  assert.deepEqual(decodeState(encodeState(s)), s);
  assert.equal(decodeState("garbage!!"), null);
  const legacy = decodeState("WyIyMDI2LTEyLTA4IiwiIiwwLDAsWyJwaG9uZSJdLCJlbiJd");
  assert.equal(legacy?.profile.arrivalDate, "2026-12-08");
  assert.deepEqual(legacy?.done, ["phone"]);
});

test("ICS uses CRLF, all-day DTEND and folds long lines", () => {
  const ics = toICS(buildTimeline(base), "fr");
  assert.ok(ics.includes("\r\n"));
  assert.ok(/DTEND;VALUE=DATE:\d{8}/.test(ics));
  for (const line of ics.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, line);
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, buildTimeline(base).length);
});

test("Google Calendar link is an all-day event on the recommended date", () => {
  const task = buildTimeline(base).find((x) => x.id === "visa-validation")!;
  assert.equal(new URL(googleCalendarUrl(task, "en")).searchParams.get("dates"), "20260908/20260909");
});

test("Ghanaian students follow the standard non-EU steps, and the choice survives a share link", () => {
  assert.deepEqual(ids({ nationality: "ghanaian" }), ids({ nationality: "other" }));
  const s = { profile: { ...base, nationality: "ghanaian" as const }, done: [], lang: "en" as const };
  assert.equal(decodeState(encodeState(s))?.profile.nationality, "ghanaian");
});
