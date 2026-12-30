import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

// Node can't import .jpg files: stand in for them the way Next.js does (src, width, height), and
// remember the file so the test can check it exists.
registerHooks({
  load(url, context, next) {
    if (/\.(jpe?g|png|webp)$/i.test(url)) {
      const path = fileURLToPath(url);
      return { format: "module", shortCircuit: true, source: `export default ${JSON.stringify({ src: path, width: 1, height: 1, exists: existsSync(path) })};` };
    }
    return next(url, context);
  },
});

const { PHOTOS, SLOTS } = await import("../data/photos.ts");
const { RESOURCES } = await import("../data/resources.ts");

test("every photo has alt text in English and French", () => {
  for (const p of PHOTOS) {
    assert.ok(p.alt.en.trim().length > 5, `${p.id}: English alt text`);
    assert.ok(p.alt.fr.trim().length > 5, `${p.id}: French alt text`);
    assert.notEqual(p.alt.en.trim(), p.alt.fr.trim(), `${p.id}: the French alt text is a translation`);
  }
});

test("every photo that isn't ours has a source and a licence", () => {
  for (const p of PHOTOS.filter((p) => p.consent === "stock" || p.credit)) {
    assert.match(p.sourceUrl ?? "", /^https:\/\//, `${p.id}: source link`);
    assert.ok(p.licence?.trim(), `${p.id}: licence`);
    assert.ok(p.credit?.trim(), `${p.id}: photographer`);
  }
});

test("stock photos are never captioned as Lille or Roubaix, unless they were really taken there", () => {
  for (const p of PHOTOS.filter((p) => p.consent === "stock")) {
    const alt = `${p.alt.en} ${p.alt.fr}`;
    for (const city of ["Lille", "Roubaix", "Tourcoing"]) {
      if (p.place !== city) assert.doesNotMatch(alt, new RegExp(city, "i"), `${p.id}: stock photo named as ${city}`);
    }
  }
  // The market photo was taken in Uganda; the student photo must never name a place.
  assert.equal(PHOTOS.find((p) => p.id === "market")?.place, undefined);
  const ask = PHOTOS.find((p) => p.id === "ask");
  assert.equal(ask?.place, undefined);
  assert.doesNotMatch(`${ask?.alt.en} ${ask?.alt.fr}`, /lille|roubaix|tourcoing/i);
});

test("the AI-edited student photo is marked as such and has written consent", () => {
  const ask = PHOTOS.find((p) => p.id === "ask");
  assert.ok(ask, "the ask photo exists");
  assert.equal(ask.aiEdited, true);
  assert.equal(ask.consent, "written");
  assert.match(ask.credit ?? "", /edited with AI/);
  // Only the photos that really were edited carry the label.
  assert.deepEqual(PHOTOS.filter((p) => p.aiEdited).map((p) => p.id), ["ask"]);
});

test("each photo is a slot or a place, once, and its file exists", () => {
  const places = new Set(RESOURCES.map((r) => r.id));
  const seen = new Set<string>();
  for (const p of PHOTOS) {
    assert.ok((SLOTS as readonly string[]).includes(p.id) || places.has(p.id), `${p.id}: not a slot or a place in data/resources.ts`);
    assert.ok(!seen.has(p.id), `${p.id}: listed twice`);
    seen.add(p.id);
    assert.ok((p.src as unknown as { exists: boolean }).exists, `${p.id}: file missing in assets/photos/`);
  }
});
