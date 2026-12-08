import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTimeline, toICS } from "../lib/timeline.ts";

const base = { arrivalDate: "2026-09-01", euCitizen: false, algerian: false, housing: "crous" as const, crousScholarship: false };

test("non-EU student gets visa validation with a 3-month hard deadline", () => {
  const t = buildTimeline(base).find((x) => x.id === "visa-validation");
  assert.ok(t);
  assert.equal(t.due, "2026-09-08");
  assert.equal(t.hardDeadline, "2026-12-01");
});

test("renewal window is 4 to 2 months before expiry", () => {
  const t = buildTimeline({ ...base, permitExpiry: "2027-08-31" }).find((x) => x.id === "renewal");
  assert.equal(t?.due, "2027-04-30");
  assert.equal(t?.hardDeadline, "2027-06-30");
});

test("EU student has no visa or renewal tasks", () => {
  const ids = buildTimeline({ ...base, euCitizen: true }).map((x) => x.id);
  assert.ok(!ids.includes("visa-validation"));
  assert.ok(!ids.includes("renewal"));
});

test("homeless arrival puts housing first and urgent", () => {
  const tl = buildTimeline({ ...base, housing: "none" });
  assert.equal(tl[0].id, "housing");
  assert.ok(!tl.some((x) => x.id === "caf"));
});

test("tasks are sorted by date and ICS is well formed", () => {
  const tl = buildTimeline(base);
  for (let i = 1; i < tl.length; i++) assert.ok(tl[i - 1].due <= tl[i].due);
  const ics = toICS(tl, "fr");
  assert.ok(ics.startsWith("BEGIN:VCALENDAR"));
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, tl.length);
});
