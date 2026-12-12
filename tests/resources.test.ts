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
