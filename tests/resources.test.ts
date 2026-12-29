import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CATEGORY_IDS, CHAIN_TOWNS, MAP_CENTERS, RESOURCES, chainSearches, directionsUrl, hasPin, placesPromptBlock, resourcesFor,
} from "../data/resources.ts";
import { CITY_IDS } from "../lib/cities.ts";

test("every resource is well formed", () => {
  const ids = new Set<string>();
  for (const r of RESOURCES) {
    assert.ok(!ids.has(r.id), `duplicate id ${r.id}`);
    ids.add(r.id);
    assert.ok(CATEGORY_IDS.includes(r.category), `${r.id}: unknown category`);
    assert.ok(r.name && r.city && r.description.en && r.description.fr, `${r.id}: missing text`);
    assert.match(r.checked, /^\d{4}-\d{2}-\d{2}$/, `${r.id}: checked must be YYYY-MM-DD`);
    assert.equal(typeof r.lat === "number", typeof r.lng === "number", `${r.id}: give both lat and lng, or neither`);
    assert.ok(r.areas === "all" || (Array.isArray(r.areas) && r.areas.length > 0), `${r.id}: areas must be "all" or a non-empty list`);
    if (r.areas !== "all") {
      for (const a of r.areas) assert.ok(CITY_IDS.includes(a), `${r.id}: unknown area ${a}`);
      assert.equal(new Set(r.areas).size, r.areas.length, `${r.id}: an area is listed twice`);
    }
    if (hasPin(r)) {
      // Near one of its cities (0.25 of latitude, 0.3 of longitude): catches swapped or mistyped
      // coordinates and a pin in the wrong city. For Lille this is the old 50.4–50.9 / 2.8–3.4 box.
      assert.ok(r.areas !== "all", `${r.id}: a place for every city can't have a pin`);
      const near = r.areas.some((a) => a !== "other" && Math.abs(r.lat - MAP_CENTERS[a].lat) < 0.25 && Math.abs(r.lng - MAP_CENTERS[a].lng) < 0.3);
      assert.ok(near, `${r.id}: coordinates outside ${r.areas.join(", ")}`);
    }
    if (r.url) assert.match(r.url, /^(https:\/\/|mailto:)/, `${r.id}: url must be https or mailto`);
  }
});

test("every category has at least one place", () => {
  for (const c of CATEGORY_IDS) assert.ok(RESOURCES.some((r) => r.category === c), `no place in ${c}`);
});

test("directions open the right maps app and drop the room details", () => {
  const r = RESOURCES.find((x) => x.id === "agorae-roubaix")!;
  const google = new URL(directionsUrl(r)!);
  assert.equal(google.hostname, "www.google.com");
  assert.equal(google.searchParams.get("destination"), "651 avenue des Nations Unies, 59100 Roubaix");
  assert.equal(new URL(directionsUrl(r, true)!).hostname, "maps.apple.com");
  assert.equal(directionsUrl(RESOURCES.find((x) => x.id === "linkee")!), null);
});

test("Université de Lille groceries: the working aid page, who can apply first, and a contact email", () => {
  const ulille = RESOURCES.filter((r) => r.category === "food" && r.url?.includes("univ-lille.fr"));
  assert.equal(ulille.length, 5);
  for (const r of ulille) {
    assert.equal(r.url, "https://www.univ-lille.fr/vie-des-campus/bourses-aides-financieres-et-materielles");
    assert.match(r.howTo!.en, /^(Université de Lille students only\.|For Université de Lille students\. At another school\? Ask them before applying\.)/, r.id);
    assert.match(r.howTo!.fr, /^(Réservé aux étudiants de l'Université de Lille\.|Pour les étudiants de l'Université de Lille\. Autre école \? Demandez-leur avant de postuler\.)/, r.id);
    assert.match(r.email ?? "", /^[a-z.-]+@[a-z.-]+\.(fr|org)$/, r.id);
  }
  assert.ok(!RESOURCES.some((r) => r.url?.includes("/food-aid")), "the old page returns 404");
});

test("La Fédépicerie is open to any school and has no pin while its street number is unclear", () => {
  const r = RESOURCES.find((x) => x.id === "fedepicerie")!;
  assert.equal(hasPin(r), false);
  assert.match(r.address!, /boulevard Vauban/);
  assert.match(r.howTo!.en, /Any school/);
});

// Every place the Lille page had before places got cities.
const LILLE_BEFORE = [
  "linkee", "crous-1-euro", "agorae-roubaix", "campusserie", "agorae-cite-scientifique", "moulinerie", "episcea", "fedepicerie",
  "barkina-exotique", "delices-exotic", "wazemmes", "too-good-to-go", "maison-internationale", "prefecture-nord", "caf-nord",
];

test("each city's page shows its own places and the ones for every city", () => {
  const lille = resourcesFor("lille").map((r) => r.id);
  for (const id of LILLE_BEFORE) assert.ok(lille.includes(id), `Lille lost ${id}`);
  const lyon = resourcesFor("lyon");
  for (const r of lyon) assert.ok(r.areas === "all" || r.areas.includes("lyon"), `${r.id} isn't a Lyon place`);
  for (const id of LILLE_BEFORE.filter((id) => !["linkee", "crous-1-euro", "too-good-to-go"].includes(id))) {
    assert.ok(!lyon.some((r) => r.id === id), `Lyon shows the Lille place ${id}`);
  }
  // Linkee follows its areas.
  assert.ok(resourcesFor("paris").some((r) => r.id === "linkee"));
  assert.ok(!resourcesFor("marseille").some((r) => r.id === "linkee"));
});

test("the Lille page has the new Lille-area places", () => {
  const lille = resourcesFor("lille").map((r) => r.id);
  for (const id of ["paris-store-roubaix", "triangle-roubaix", "triangle-lomme", "triangle-tourcoing", "amitie-partage", "cop1-lille", "aldi", "leclerc"]) {
    assert.ok(lille.includes(id), id);
  }
});

test("every city, Other city included, has at least one free food and one budget place", () => {
  for (const city of CITY_IDS) {
    const here = resourcesFor(city);
    assert.ok(here.some((r) => r.category === "food"), `${city}: no food place`);
    assert.ok(here.some((r) => r.category === "budget"), `${city}: no budget place`);
  }
});

test("places are grouped by category, the city's own ones first", () => {
  for (const city of CITY_IDS) {
    const here = resourcesFor(city);
    const rank = here.map((r) => CATEGORY_IDS.indexOf(r.category) * 2 + (r.areas === "all" ? 1 : 0));
    assert.deepEqual(rank, [...rank].sort((a, b) => a - b), city);
  }
});

test("chain cards search for the chain in each town, or the chain alone for Other city", () => {
  const aldi = RESOURCES.find((r) => r.id === "aldi")!;
  assert.equal(aldi.chain, "Aldi");
  for (const city of CITY_IDS) {
    const s = chainSearches(aldi, city);
    if (city === "other") {
      assert.equal(s.length, 1);
      assert.equal(s[0].town, null);
      assert.equal(new URL(s[0].url).searchParams.get("query"), "Aldi");
      assert.equal(new URL(chainSearches(aldi, city, true)[0].url).searchParams.get("q"), "Aldi");
      continue;
    }
    assert.deepEqual(s.map((x) => x.town), CHAIN_TOWNS[city]);
    for (const x of s) {
      const google = new URL(x.url);
      assert.equal(google.hostname, "www.google.com");
      assert.equal(google.searchParams.get("query"), `Aldi ${x.town}`);
    }
    for (const x of chainSearches(aldi, city, true)) {
      const apple = new URL(x.url);
      assert.equal(apple.hostname, "maps.apple.com");
      assert.equal(apple.searchParams.get("q"), `Aldi ${x.town}`);
    }
  }
  assert.deepEqual(chainSearches(aldi, "lille").map((x) => x.town), ["Lille", "Roubaix", "Tourcoing"]);
  assert.deepEqual(chainSearches(RESOURCES.find((r) => r.id === "wazemmes")!, "lille"), []);
});

test("the Ask assistant gets a city's own places, never the ones for every city, and nothing for Lille", () => {
  assert.equal(placesPromptBlock("lille"), "");
  const lyon = placesPromptBlock("lyon");
  assert.match(lyon, /AGORAé Lyon 1/);
  assert.match(lyon, /2 rue Lounès Matoub/);
  assert.match(lyon, /https:\/\/cop1\.fr\/ville\/lyon\//);
  assert.doesNotMatch(lyon, /Aldi|Crous restaurants|Too Good To Go|Roubaix/);
  assert.match(placesPromptBlock("other"), /cop1\.fr\/beneficier/);
});
