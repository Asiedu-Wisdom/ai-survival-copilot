import { test } from "node:test";
import assert from "node:assert/strict";
import { buildJourney, templateFor, timelineFor } from "../modules/journey/engine.ts";
import { toICS } from "../modules/journey/timeline.ts";
import { lateness } from "../modules/journey/lateness.ts";
import { decodeState, encodeState, type SavedState } from "../lib/share.ts";
import { readLocal, toSaved } from "../modules/journey/local.ts";
import { buildPreDeparture, CHECKED, hasPreDeparture } from "../modules/journey/predeparture.ts";
import { whyShown } from "../modules/journey/reasons.ts";
import { FROM_GHANA, IN_FRANCE } from "../modules/journey/stages.ts";
import type { About } from "../modules/journey/about.ts";
import type { Profile } from "../modules/journey/timeline.ts";

const ghanaian: Profile = { city: "lille", nationality: "ghanaian", status: "vls-ts-student", housing: "none", hasBank: false, arrivalDate: "2027-09-01", permitExpiry: undefined, crousScholarship: false };
const ids = (p: Profile, a: About) => buildPreDeparture(p, a).map((t) => t.id);

test("who gets the Ghana before-departure steps", () => {
  assert.equal(hasPreDeparture(ghanaian, { pathway: "independent", residenceCountry: "GH" }), true);
  assert.equal(hasPreDeparture(ghanaian, { pathway: "exchange" }), true); // Ghanaian, residence not given
  assert.equal(hasPreDeparture(ghanaian, { pathway: "unsure", residenceCountry: "GH" }), true);
  assert.equal(hasPreDeparture({ ...ghanaian, nationality: "other" }, { pathway: "exchange", residenceCountry: "GH" }), true); // lives in Ghana
  assert.equal(hasPreDeparture(ghanaian, { pathway: "in_france" }), false); // already here
  assert.equal(hasPreDeparture(ghanaian, {}), false); // V1 students
  assert.equal(hasPreDeparture({ ...ghanaian, nationality: "other" }, { pathway: "exchange" }), false); // another country
  assert.equal(hasPreDeparture({ ...ghanaian, nationality: "eu" }, { pathway: "independent", residenceCountry: "GH" }), false); // EU citizen in Ghana: no visa
  assert.equal(templateFor(ghanaian, { pathway: "exchange" }).id, FROM_GHANA.id);
  assert.equal(templateFor(ghanaian, { pathway: "in_france" }).id, IN_FRANCE.id);
});

test("applying yourself: Études en France file, fee, interview, accept offer, then visa", () => {
  assert.deepEqual(ids(ghanaian, { pathway: "independent" }).sort(), [
    "gh-accept-offer", "gh-blocked-account", "gh-eef-fee", "gh-eef-file", "gh-eef-interview", "gh-first-housing", "gh-visa-apply", "gh-visa-appointment",
  ]);
});

test("exchange: records the admission instead of applying; no accept-offer step", () => {
  const list = ids(ghanaian, { pathway: "exchange" });
  assert.ok(list.includes("gh-eef-exchange"));
  assert.ok(!list.includes("gh-eef-file") && !list.includes("gh-accept-offer"));
  const fee = buildPreDeparture(ghanaian, { pathway: "exchange" }).find((t) => t.id === "gh-eef-fee")!;
  assert.deepEqual(fee.dependencies, ["gh-eef-exchange"]);
  assert.match(fee.detail.en, /Erasmus\+/); // the only exchange students who don't pay
});

test("2027/2028 intake uses the published calendar; other intakes are estimates marked to confirm", () => {
  const t = Object.fromEntries(buildPreDeparture(ghanaian, { pathway: "independent" }).map((x) => [x.id, x]));
  assert.equal(t["gh-eef-file"].due, "2027-01-15");
  assert.equal(t["gh-eef-file"].hardDeadline, "2027-01-31");
  assert.equal(t["gh-accept-offer"].due, "2027-05-31"); // the earlier of the two published dates
  assert.match(t["gh-accept-offer"].confirm!.en, /7 June/);
  assert.equal(t["gh-eef-file"].confirm, undefined);
  assert.equal(t["gh-visa-apply"].due, "2027-07-03"); // 2 months before arrival (official advice)

  const later = Object.fromEntries(buildPreDeparture({ ...ghanaian, arrivalDate: "2028-09-01" }, { pathway: "independent" }).map((x) => [x.id, x]));
  assert.ok(later["gh-eef-file"].due < "2028-09-01" && later["gh-eef-file"].hardDeadline === undefined);
  assert.match(later["gh-eef-file"].confirm!.en, /estimates/);
});

test("the amount to block is never stated as one certain figure", () => {
  const t = buildPreDeparture(ghanaian, { pathway: "independent" }).find((x) => x.id === "gh-blocked-account")!;
  assert.match(t.confirm!.en, /€615/);
  assert.match(t.confirm!.en, /old amount/); // 615 € is the amount before 1 December 2026
  assert.match(t.confirm!.en, /€891\.80/);
  assert.doesNotMatch(t.detail.en, /€\d/);
});

test("every step: official https source, check date, reason, stage; dependencies exist", () => {
  for (const pathway of ["independent", "exchange", "unsure"] as const) {
    const j = buildJourney(ghanaian, {}, undefined, { pathway, residenceCountry: "GH" });
    assert.equal(j.templateId, "from-ghana");
    const all = new Set(j.tasks.map((t) => t.id));
    for (const t of j.tasks.filter((x) => x.id.startsWith("gh-"))) {
      assert.match(t.link, /^https:\/\/(www\.)?(ghana\.campusfrance\.org|etudiant\.gouv\.fr|france-visas\.gouv\.fr)\//, t.id);
      assert.equal(t.checked, CHECKED, t.id);
      assert.ok(whyShown(t.id, ghanaian), `${t.id} has a reason`);
      assert.ok(["apply", "admission", "visa"].includes(t.stage), t.id);
      for (const d of t.dependencies) assert.ok(all.has(d), `${t.id} depends on missing ${d}`);
      for (const p of [t.title, t.detail, ...(t.confirm ? [t.confirm] : [])]) assert.ok(p.en && p.fr, t.id);
    }
    // Before-departure steps come before the in-France ones.
    assert.ok(j.tasks[0].id.startsWith("gh-"));
  }
});

test("visa steps wait for admission, money and housing", () => {
  const j = buildJourney(ghanaian, {}, undefined, { pathway: "independent" });
  const visa = j.tasks.find((t) => t.id === "gh-visa-apply")!;
  assert.equal(visa.status, "blocked");
  assert.deepEqual(visa.dependencies.sort(), ["gh-accept-offer", "gh-blocked-account", "gh-first-housing"]);
});

test("arriving in France keeps before-departure progress (archived, not lost)", () => {
  const progress = { "gh-eef-fee": { status: "done" as const }, phone: { status: "done" as const } };
  const before = buildJourney(ghanaian, progress, undefined, { pathway: "exchange" });
  assert.equal(before.tasks.find((t) => t.id === "gh-eef-fee")?.savedStatus, "done");
  const after = buildJourney(ghanaian, progress, undefined, { pathway: "in_france" });
  assert.equal(after.templateId, "in-france");
  assert.deepEqual(after.archived, ["gh-eef-fee"]);
  assert.equal(after.tasks.find((t) => t.id === "phone")?.savedStatus, "done");
});

test("share link v5 carries the journey choice; links without it keep the old format", () => {
  const withAbout: SavedState = { profile: ghanaian, done: ["gh-eef-fee"], lang: "fr", inProgress: [], notApplicable: [], about: { pathway: "exchange", residenceCountry: "GH" } };
  assert.deepEqual(decodeState(encodeState(withAbout)), withAbout);
  const plain = toSaved(ghanaian, {}, "en", { institution: "KNUST" }); // nothing that picks the journey
  assert.equal(plain.about, undefined);
  assert.equal(JSON.parse(Buffer.from(encodeState(plain), "base64url").toString())[0], 3);
  // Unknown pathway index or country: ignored, the link still opens.
  const odd = Buffer.from(JSON.stringify([5, "2027-09-01", "", 0, 3, 3, 0, 0, [], "en", [], [], 99, "XX"])).toString("base64url");
  assert.equal(decodeState(odd)?.about, undefined);
  assert.equal(decodeState(odd)?.profile.nationality, "ghanaian");
});

test("opening a link on another device brings the journey choice with it", () => {
  const code = encodeState(toSaved(ghanaian, {}, "en", { pathway: "independent", residenceCountry: "GH" }));
  const store = new Map<string, string>([["sc-journey", JSON.stringify({ v: 1, progress: {}, docs: {}, about: { pathway: "in_france", institution: "Université de Lille" } })]]);
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  const local = readLocal(storage, decodeState(code));
  assert.equal(local.about?.pathway, "independent");
  assert.equal(local.about?.institution, "Université de Lille"); // the rest of this device's answers stay
});

test("calendar: Ghana steps are in it, with the to-be-confirmed note", () => {
  const tasks = timelineFor(ghanaian, { pathway: "independent", residenceCountry: "GH" });
  assert.ok(tasks.some((t) => t.id === "gh-blocked-account"));
  const ics = toICS(tasks.filter((t) => t.id === "gh-blocked-account"), "fr");
  assert.match(ics, /À confirmer :/);
  assert.equal(timelineFor(ghanaian, { pathway: "in_france" }).some((t) => t.id.startsWith("gh-")), false);
});

test("a missed before-departure date stays late; it never turns into 'when you can'", () => {
  const j = buildJourney(ghanaian, {}, "2027-08-20", { pathway: "independent" });
  const accept = j.tasks.find((t) => t.id === "gh-accept-offer")!; // due 31 May 2027, no legal deadline
  assert.equal(lateness(accept, "2027-08-20"), "late");
});
