import { test } from "node:test";
import assert from "node:assert/strict";
import { asksScholarship, cleanAbout, comingSoon, isSettled } from "../modules/journey/about.ts";
import { JOURNEY_KEY, readLocal, writeLocal } from "../modules/journey/local.ts";
import { profileToRow, rowToAbout, rowToProfile } from "../modules/journey/rows.ts";
import type { Profile } from "../modules/journey/timeline.ts";

const profile: Profile = { city: "lille", nationality: "ghanaian", status: "vls-ts-student", housing: "none", hasBank: false, arrivalDate: "2027-09-01", permitExpiry: undefined, crousScholarship: false };

function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
}

test("cleanAbout keeps good values and drops bad ones", () => {
  assert.deepEqual(cleanAbout(null), {});
  assert.deepEqual(cleanAbout("x"), {});
  assert.deepEqual(
    cleanAbout({ pathway: "exchange", residenceCountry: "GH", institution: "  Université de Lille ", studyStart: "2027-09-15", guessed: ["city", "nope", "arrival"] }),
    { pathway: "exchange", residenceCountry: "GH", institution: "Université de Lille", studyStart: "2027-09-15", guessed: ["city", "arrival"] },
  );
  assert.deepEqual(cleanAbout({ pathway: "moon", residenceCountry: "Ghana", institution: "", studyStart: "15/09/2027", guessed: [] }), {});
  assert.equal(cleanAbout({ institution: "x".repeat(500) }).institution?.length, 200);
});

test("housing and bank are guessed separately; an old 'situation' guess means both", () => {
  assert.deepEqual(cleanAbout({ guessed: ["situation", "city"] }).guessed, ["city", "housing", "bank"]);
  assert.deepEqual(cleanAbout({ guessed: ["bank"] }).guessed, ["bank"]);
  assert.deepEqual(cleanAbout({ guessed: ["housing", "situation"] }).guessed, ["housing", "bank"]);
});

test("one rule for the scholarship question and its Profile row", () => {
  assert.equal(asksScholarship(profile, { pathway: "in_france" }), true);
  assert.equal(asksScholarship(profile, { pathway: "exchange" }), false);
  assert.equal(asksScholarship({ ...profile, nationality: "eu", status: "aps" }, {}), true);
  assert.equal(asksScholarship({ ...profile, status: "aps" }, {}), false);
  assert.equal(asksScholarship({ ...profile, status: "talent" }, {}), false);
  assert.equal(isSettled({ ...profile, status: "student-renewal" }), true);
  assert.equal(isSettled({ ...profile, nationality: "eu", status: "aps" }), false);
});

test("comingSoon: every pathway except already in France", () => {
  assert.equal(comingSoon({ pathway: "in_france" }), false);
  assert.equal(comingSoon({}), false); // V1 students: already here
  assert.equal(comingSoon({ pathway: "exchange" }), true);
  assert.equal(comingSoon({ pathway: "independent" }), true);
  assert.equal(comingSoon({ pathway: "unsure" }), true);
});

test("onboarding answers survive a save and reload on the device", () => {
  const s = memory();
  const about = { pathway: "independent" as const, residenceCountry: "GH", institution: "JUNIA", guessed: ["city" as const] };
  writeLocal(s, { profile, progress: {}, docs: {}, about }, "en", 1);
  assert.deepEqual(readLocal(s).about, about);
  // A copy written before onboarding answers existed reads as "no answers".
  s.setItem(JOURNEY_KEY, JSON.stringify({ v: 1, progress: {}, docs: {} }));
  assert.deepEqual(readLocal(s).about, {});
});

test("onboarding answers go to the profile row and back; guesses stay on the device", () => {
  const row = profileToRow("u1", profile, "en", { pathway: "exchange", residenceCountry: "GH", institution: "JUNIA", studyStart: "2027-09-15", guessed: ["arrival"] });
  assert.equal(row.pathway, "exchange");
  assert.equal(row.residence_country, "GH");
  assert.equal(row.institution, "JUNIA");
  assert.equal(row.study_start, "2027-09-15");
  assert.deepEqual(rowToAbout(row), { pathway: "exchange", residenceCountry: "GH", institution: "JUNIA", studyStart: "2027-09-15" });
  assert.deepEqual(rowToProfile(row), profile);
  // Without answers (V1 students and older copies): already in France, as before.
  assert.equal(profileToRow("u1", profile, "en").pathway, "in_france");
  assert.equal(profileToRow("u1", profile, "en").residence_country, null);
});
