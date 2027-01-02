import { test } from "node:test";
import assert from "node:assert/strict";
import { ALIASES, COUNTRY_CODES, EEF, LOCAL, OTHER_SITES, UNCLEAR, VISA_NOTES, routeFor } from "../modules/journey/countries.ts";
import { countryName, searchCountries } from "../modules/journey/countryNames.ts";
import { ABROAD_STAGES, abroadRoute, buildAbroad, needsCountry, routeLine } from "../modules/journey/abroad.ts";
import { buildJourney, templateFor } from "../modules/journey/engine.ts";
import { whyShown } from "../modules/journey/reasons.ts";
import { FROM_ABROAD, TEMPLATE_HISTORY, TEMPLATES } from "../modules/journey/stages.ts";
import { decodeState, encodeState } from "../lib/share.ts";
import { toSaved } from "../modules/journey/local.ts";
import type { About, Pathway } from "../modules/journey/about.ts";
import type { Profile } from "../modules/journey/timeline.ts";

const student: Profile = { city: "lille", nationality: "other", status: "vls-ts-student", housing: "none", hasBank: false, arrivalDate: "2027-09-01", permitExpiry: undefined, crousScholarship: false };
const eu: Profile = { ...student, nationality: "eu" };
const BEFORE = new Set(["apply", "admission", "visa", "pre-departure"]);
const ids = (p: Profile, a: About) => buildAbroad(p, a).map((t) => t.id);
const byId = (p: Profile, a: About) => Object.fromEntries(buildAbroad(p, a).map((t) => [t.id, t]));

// ---------- Country data ----------

test("countries: 75 Études en France countries plus Macau; every code known, once, without France", () => {
  assert.equal(Object.keys(EEF).length, 76);
  assert.equal(new Set(COUNTRY_CODES).size, COUNTRY_CODES.length, "no duplicates");
  assert.ok(!COUNTRY_CODES.includes("FR"), "France isn't a country to leave from");
  for (const map of [EEF, OTHER_SITES, LOCAL, VISA_NOTES, ALIASES]) for (const code of Object.keys(map)) assert.ok(COUNTRY_CODES.includes(code), code);
  for (const code of UNCLEAR) assert.ok(COUNTRY_CODES.includes(code), code);
  for (const code of COUNTRY_CODES) {
    assert.notEqual(countryName(code, "en"), code, `${code} has an English name`);
    assert.notEqual(countryName(code, "fr"), code, `${code} has a French name`);
  }
  assert.equal(routeFor("KE"), "eef");
  assert.equal(routeFor("UG"), "direct");
  assert.equal(routeFor("NE"), "unclear");
  assert.equal(routeFor("XX"), undefined);
  assert.equal(routeFor(undefined), undefined);
});

test("search ignores accents and capitals, and knows English, French and other names", () => {
  const codes = (q: string, lang: "en" | "fr" = "en") => searchCountries(q, lang).map((c) => c.code);
  for (const q of ["ivory", "Côte d'Ivoire", "Côte d’Ivoire", "cote", "COTE D'IVOIRE"]) assert.ok(codes(q).includes("CI"), q);
  assert.ok(codes("UK").includes("GB"));
  assert.ok(codes("Allemagne").includes("DE"));
  assert.ok(codes("allemagne", "fr").includes("DE"));
  assert.ok(codes("germany", "fr").includes("DE"), "English names work in French too");
  assert.deepEqual(codes("zzzz"), [], "nothing matches");
  assert.equal(searchCountries("", "fr").length, COUNTRY_CODES.length, "an empty search shows every country");
  const fr = searchCountries("", "fr").map((c) => c.name);
  assert.deepEqual(fr, [...fr].sort((a, b) => a.localeCompare(b, "fr")), "sorted by name in the current language");
});

// ---------- Every country ----------

test("every country and pathway: a journey with before-departure steps that are complete and consistent", () => {
  for (const code of COUNTRY_CODES) {
    for (const pathway of ["exchange", "independent", "unsure"] as Pathway[]) {
      const about: About = { pathway, residenceCountry: code };
      const j = buildJourney(student, {}, undefined, about);
      const label = `${code} ${pathway}`;
      const before = j.tasks.filter((t) => BEFORE.has(t.stage));
      assert.ok(before.length > 0, `${label}: has before-departure steps`);
      const all = new Set(j.tasks.map((t) => t.id));
      for (const t of j.tasks) {
        assert.ok(t.stage, `${label} ${t.id}: stage`);
        for (const d of t.dependencies) assert.ok(all.has(d), `${label} ${t.id} depends on missing ${d}`);
        assert.match(t.link, /^https:\/\//, `${label} ${t.id}: https link`);
        assert.ok(whyShown(t.id, student, about), `${label} ${t.id}: reason`);
        const texts = [t.title, t.detail, ...(t.confirm ? [t.confirm] : []), whyShown(t.id, student, about)!];
        for (const x of texts) {
          assert.ok(x.en.trim() && x.fr.trim(), `${label} ${t.id}: English and French`);
          assert.doesNotMatch(x.en + x.fr, /\{country\}|\{c\}|undefined/, `${label} ${t.id}: no leftover`);
        }
      }
      if (code !== "GH") {
        assert.equal(j.templateId, "from-abroad", label);
        for (const t of before) assert.ok(t.id.startsWith("ab-"), `${label}: ${t.id}`);
      }
    }
  }
});

test("the template lists every step abroad.ts can return, and its history has the live version", () => {
  for (const id of Object.keys(ABROAD_STAGES)) assert.ok(FROM_ABROAD.taskStage[id], id);
  assert.equal(TEMPLATES["from-abroad"], FROM_ABROAD);
  assert.deepEqual(TEMPLATE_HISTORY["from-abroad"].at(-1), { version: FROM_ABROAD.version, taskIds: Object.keys(FROM_ABROAD.taskStage) });
  assert.deepEqual(FROM_ABROAD.stages.slice(0, 4), ["apply", "admission", "visa", "pre-departure"]);
});

// ---------- Routes ----------

test("Kenya, exchange: registers the exchange on Études en France; no offer to accept", () => {
  const list = ids(student, { pathway: "exchange", residenceCountry: "KE" });
  assert.ok(list.includes("ab-eef-exchange") && list.includes("ab-exchange-place"));
  assert.ok(!list.includes("ab-accept-offer") && !list.includes("ab-eef-file"));
  // The exchange place comes first on every screen.
  const j = buildJourney(student, {}, undefined, { pathway: "exchange", residenceCountry: "KE" });
  const order = j.tasks.map((t) => t.id);
  assert.ok(order.indexOf("ab-exchange-place") < order.indexOf("ab-eef-exchange"));
});

test("Kenya, applying: the local fee and the 31 January date", () => {
  const t = byId(student, { pathway: "independent", residenceCountry: "KE" });
  assert.equal(t["ab-eef-file"].due, "2027-01-31");
  assert.match(t["ab-eef-fee"].detail.en, /7,999 KES/);
  assert.equal(t["ab-eef-fee"].due, "2027-02-10");
  assert.equal(t["ab-accept-offer"].due, "2027-05-31");
  assert.match(t["ab-visa-apply"].detail.en, /about 50\u00a0€/);
  assert.match(routeLine(student, { pathway: "independent", residenceCountry: "KE" })!.en, /^You live in Kenya: you go through Études en France\.$/);
});

test("Brazil, exchange: R$600 and no interview for exchange students", () => {
  const t = byId(student, { pathway: "exchange", residenceCountry: "BR" });
  assert.match(t["ab-eef-fee"].detail.en, /R\$600/);
  assert.match(t["ab-eef-fee"].detail.fr, /600 R\$/);
  assert.match(t["ab-eef-interview"].detail.en, /exempt from the interview/);
  assert.match(t["ab-eef-interview"].detail.fr, /dispensés d'entretien/);
});

test("Uganda, exchange: no Études en France step; visa fee about 99 €; told to leave the Études en France number blank", () => {
  const list = ids(student, { pathway: "exchange", residenceCountry: "UG" });
  assert.ok(!list.some((id) => id.startsWith("ab-eef")), list.join());
  const t = byId(student, { pathway: "exchange", residenceCountry: "UG" });
  assert.match(t["ab-visa-apply"].detail.en, /about 99\u00a0€/);
  assert.match(t["ab-visa-apply"].detail.en, /leave it blank/);
  assert.deepEqual(t["ab-visa-apply"].dependencies.sort(), ["ab-exchange-place", "ab-first-housing", "ab-funds"]);
  assert.match(routeLine(student, { pathway: "exchange", residenceCountry: "UG" })!.en, /without Études en France/);
});

test("Niger: ask Campus France first; no visa fee given; the embassy note", () => {
  const t = byId(student, { pathway: "independent", residenceCountry: "NE" });
  assert.ok(t["ab-unclear-ask"]);
  assert.doesNotMatch(t["ab-visa-apply"].detail.en, /€/);
  assert.match(t["ab-visa-apply"].detail.en, /Niamey is closed/);
  assert.ok(t["ab-visa-apply"].dependencies.includes("ab-unclear-ask"));
});

test("Ghana keeps its own steps; an EU citizen gets no visa step, wherever they live", () => {
  const gh = buildJourney(student, {}, undefined, { pathway: "independent", residenceCountry: "GH" });
  assert.equal(gh.templateId, "from-ghana");
  assert.ok(gh.tasks.filter((t) => BEFORE.has(t.stage)).every((t) => t.id.startsWith("gh-")));
  for (const country of ["GH", "KE", undefined]) {
    for (const pathway of ["exchange", "independent"] as Pathway[]) {
      const a: About = { pathway, residenceCountry: country };
      assert.equal(abroadRoute(eu, a), "eu");
      const j = buildJourney(eu, {}, undefined, a);
      assert.equal(j.templateId, "from-abroad");
      assert.ok(!j.tasks.some((t) => t.stage === "visa" || t.id.startsWith("gh-")), `${country} ${pathway}`);
      assert.ok(j.tasks.some((t) => t.id === "ab-eu-health-card"));
    }
  }
  assert.ok(ids(eu, { pathway: "independent" }).includes("ab-eu-apply"));
  assert.ok(ids(eu, { pathway: "exchange" }).includes("ab-exchange-place"));
});

test("no country saved and not Ghanaian: no before-departure steps, and the card asks for the country", () => {
  const a: About = { pathway: "independent" };
  assert.equal(templateFor(student, a).id, "in-france");
  assert.deepEqual(buildAbroad(student, a), []);
  assert.ok(needsCountry(student, a));
  assert.ok(!needsCountry(eu, a), "EU citizens aren't asked");
  assert.ok(!needsCountry({ ...student, nationality: "ghanaian" }, a), "Ghanaians who chose before keep their steps");
  assert.ok(!needsCountry(student, { pathway: "in_france" }), "already in France");
  assert.equal(routeLine(student, a), undefined);
});

test("another intake: dates are estimates and the steps say so; the 2027 dates don't leak in", () => {
  const t = byId({ ...student, arrivalDate: "2028-09-01" }, { pathway: "independent", residenceCountry: "KE" });
  assert.ok(t["ab-eef-file"].due < "2028-09-01" && t["ab-eef-file"].due > "2027-09-01");
  assert.match(t["ab-eef-file"].confirm!.en, /estimates/);
  assert.doesNotMatch(t["ab-accept-offer"].detail.en, /2027/);
  const direct = byId({ ...student, arrivalDate: "2028-09-01" }, { pathway: "independent", residenceCountry: "UG" });
  assert.doesNotMatch(direct["ab-direct-apply"].detail.en, /2027/);
});

test("living in an EU country: the visa step says to ask about EU mobility rules", () => {
  const t = byId(student, { pathway: "independent", residenceCountry: "DE" });
  assert.match(t["ab-visa-apply"].confirm!.en, /EU mobility rules/);
  assert.doesNotMatch(byId(student, { pathway: "independent", residenceCountry: "UG" })["ab-visa-apply"].confirm!.en, /mobility/);
});

test("changing the country keeps progress: archived, and back when the country comes back", () => {
  const progress = { "ab-funds": { status: "done" as const }, "ab-eef-fee": { status: "done" as const } };
  const ke = buildJourney(student, progress, undefined, { pathway: "independent", residenceCountry: "KE" });
  assert.equal(ke.tasks.find((t) => t.id === "ab-eef-fee")?.savedStatus, "done");
  const ug = buildJourney(student, progress, undefined, { pathway: "independent", residenceCountry: "UG" });
  assert.deepEqual(ug.archived, ["ab-eef-fee"]);
  assert.equal(ug.tasks.find((t) => t.id === "ab-funds")?.savedStatus, "done", "a step both routes share keeps its tick");
  const back = buildJourney(student, progress, undefined, { pathway: "independent", residenceCountry: "KE" });
  assert.equal(back.tasks.find((t) => t.id === "ab-eef-fee")?.savedStatus, "done");
});

// ---------- Share links ----------

test("share links carry any known country, still open old Ghana links, and ignore unknown codes", () => {
  const code = encodeState(toSaved(student, {}, "en", { pathway: "exchange", residenceCountry: "KE" }));
  assert.equal(decodeState(code)?.about?.residenceCountry, "KE");
  const oldGhana = Buffer.from(JSON.stringify([5, "2027-09-01", "", 0, 3, 3, 0, 0, [], "en", [], [], 1, "GH"])).toString("base64url");
  assert.deepEqual(decodeState(oldGhana)?.about, { pathway: "exchange", residenceCountry: "GH" });
  const unknown = Buffer.from(JSON.stringify([5, "2027-09-01", "", 0, 3, 2, 0, 0, [], "en", [], [], 1, "XX"])).toString("base64url");
  assert.deepEqual(decodeState(unknown)?.about, { pathway: "exchange" });
  assert.equal(toSaved(student, {}, "en", { pathway: "exchange", residenceCountry: "XX" }).about?.residenceCountry, undefined);
});
