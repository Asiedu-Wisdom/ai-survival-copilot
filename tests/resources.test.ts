import { test } from "node:test";
import assert from "node:assert/strict";
import { CATEGORY_IDS, RESOURCES, directionsUrl, hasPin } from "../data/resources.ts";

test("every resource is well formed", () => {
  const ids = new Set<string>();
  for (const r of RESOURCES) {
    assert.ok(!ids.has(r.id), `duplicate id ${r.id}`);
    ids.add(r.id);
    assert.ok(CATEGORY_IDS.includes(r.category), `${r.id}: unknown category`);
    assert.ok(r.name && r.city && r.description.en && r.description.fr, `${r.id}: missing text`);
    assert.match(r.checked, /^\d{4}-\d{2}-\d{2}$/, `${r.id}: checked must be YYYY-MM-DD`);
    assert.equal(typeof r.lat === "number", typeof r.lng === "number", `${r.id}: give both lat and lng, or neither`);
    if (hasPin(r)) {
      // Lille metropole and around: catches swapped or mistyped coordinates.
      assert.ok(r.lat > 50.4 && r.lat < 50.9 && r.lng > 2.8 && r.lng < 3.4, `${r.id}: coordinates outside the Lille area`);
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
