import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_IMAGE_CHARS, MAX_IMAGES, SCAM_IMAGE_SCHEMA, checkImages, isLinkOnly, keywordRisk, keywordScan, maxRisk, restoredResult } from "../lib/scam.ts";
import { MAX_SIDE, exportPlan, fitSize, tooLong } from "../lib/screenshot.ts";
import { packSaved, unpackSaved } from "../lib/saved.ts";

const ids = (t: string) => keywordScan(t).map((h) => h.id);

test("classic Western Union + landlord abroad scam is high risk", () => {
  const t = "I am currently working in London, pay the deposit by Western Union and I will send the keys by DHL.";
  assert.deepEqual(ids(t).sort(), ["abroad", "keys-by-post", "untraceable-payment"]);
  assert.equal(keywordRisk(keywordScan(t)), "high");
});

test("French scam message is detected", () => {
  const t = "Je suis actuellement en Angleterre, merci de payer par Transcash avant la visite, les clés par la poste.";
  assert.ok(ids(t).includes("untraceable-payment"));
  assert.ok(ids(t).includes("keys-by-post"));
  assert.ok(ids(t).includes("pay-before-visit"));
});

test("a normal listing is low risk", () => {
  const t = "Studio 20m² meublé à Lille, 520€ charges comprises. Visite possible samedi, bail d'un an, dépôt de garantie 2 mois.";
  assert.deepEqual(ids(t), []);
  assert.equal(keywordRisk(keywordScan(t)), "low");
});

test("keyword scan can only raise the AI's risk", () => {
  assert.equal(maxRisk("low", "high"), "high");
  assert.equal(maxRisk("high", "low"), "high");
  assert.equal(maxRisk("medium", "low"), "medium");
});

// ---------- Screenshots ----------

test("image size: the longest side is at most 2000 px, the shape is kept, never enlarged", () => {
  assert.deepEqual(fitSize(1170, 2532), { width: 924, height: 2000 }); // an iPhone screenshot
  assert.deepEqual(fitSize(4000, 3000), { width: 2000, height: 1500 });
  assert.deepEqual(fitSize(800, 600), { width: 800, height: 600 });
  assert.deepEqual(fitSize(2000, 1000), { width: 2000, height: 1000 });
});

test("image size: quality goes down first, then the size, never under 600 px", () => {
  const plan = exportPlan(1170, 2532);
  assert.deepEqual(plan.slice(0, 4).map((p) => p.quality), [0.85, 0.75, 0.65, 0.55]);
  assert.ok(plan.slice(0, 4).every((p) => p.height === MAX_SIDE));
  const later = plan.slice(4);
  assert.ok(later.length > 0 && later.every((p) => p.quality === 0.55));
  for (let i = 1; i < plan.length; i++) assert.ok(Math.max(plan[i].width, plan[i].height) <= Math.max(plan[i - 1].width, plan[i - 1].height));
  assert.ok(plan.every((p) => Math.max(p.width, p.height) >= 600));
  // A small image is never made bigger.
  assert.ok(exportPlan(500, 400).every((p) => p.width === 500 && p.height === 400));
});

test("very tall or very wide images are refused: ask for separate screenshots", () => {
  assert.equal(tooLong(1170, 2532), false);
  assert.equal(tooLong(1000, 3000), false);
  assert.equal(tooLong(1000, 3001), true); // a long scrolling capture
  assert.equal(tooLong(4000, 1000), true);
});

const JPEG = "/9j/4AAQSkZJRgABAQAAAQABAAD"; // starts with FF D8 FF
const jpeg = (n: number) => (JPEG + "A".repeat(n)).slice(0, n);

test("image check: JPEG base64 only, at most 3, at most 1.3 million characters each", () => {
  assert.deepEqual(checkImages(undefined), { ok: true, images: [] });
  assert.deepEqual(checkImages([jpeg(400)]), { ok: true, images: [jpeg(400)] });
  // Wrong type: PNG bytes, a data: URL, not base64, not a string, not a list.
  assert.deepEqual(checkImages(["iVBORw0KGgoAAAANSUhEUgAA"]), { ok: false, reason: "type" });
  assert.deepEqual(checkImages(["data:image/jpeg;base64," + jpeg(400)]), { ok: false, reason: "type" });
  assert.deepEqual(checkImages(["/9j/" + "!!!!"]), { ok: false, reason: "type" });
  assert.deepEqual(checkImages([42]), { ok: false, reason: "type" });
  assert.deepEqual(checkImages("/9j/AAAA"), { ok: false, reason: "type" });
  // Too many.
  assert.deepEqual(checkImages(Array(MAX_IMAGES + 1).fill(jpeg(400))), { ok: false, reason: "count" });
  // Too large.
  assert.deepEqual(checkImages([jpeg(MAX_IMAGE_CHARS + 4)]), { ok: false, reason: "size" });
  assert.equal(checkImages([jpeg(MAX_IMAGE_CHARS)]).ok, true);
  // Three of the largest still fit under Vercel's 4.5 MB body limit, with room for the text.
  assert.ok(MAX_IMAGES * MAX_IMAGE_CHARS + 6000 * 4 < 4.5 * 1024 * 1024);
});

test("a link alone is not sent to the AI; a link inside a message is", () => {
  assert.equal(isLinkOnly("https://www.leboncoin.fr/ad/locations/123456"), true);
  assert.equal(isLinkOnly("  www.example.com/flat \n https://fb.com/x  "), true);
  assert.equal(isLinkOnly("Is this one safe? https://www.leboncoin.fr/ad/locations/123456"), false);
  assert.equal(isLinkOnly(""), false);
});

test("masked IBANs: [IBAN GB] is a foreign account, [IBAN FR] is not", () => {
  assert.ok(ids("Pay the deposit to [IBAN GB] today").includes("foreign-account"));
  assert.ok(ids("Virement sur [IBAN ES] avant la visite").includes("foreign-account"));
  assert.ok(!ids("Virement sur [IBAN FR] après la signature du bail").includes("foreign-account"));
});

test("the screenshot schema adds the status and the transcript to the text schema", () => {
  assert.deepEqual(SCAM_IMAGE_SCHEMA.properties.status.enum, ["ok", "unreadable", "not_housing"]);
  assert.ok(SCAM_IMAGE_SCHEMA.required.includes("transcript") && SCAM_IMAGE_SCHEMA.required.includes("risk"));
  assert.match(SCAM_IMAGE_SCHEMA.properties.transcript.description, /\[IBAN XX\]/);
});

test("old saved checks still load; new ones keep the transcript; notices and errors don't come back", () => {
  // Saved before screenshots existed: no status, no transcript.
  const old = { text: "I am in London", lang: "en", result: { risk: "high", summary: "Money first.", red_flags: [], next_steps: ["Don't pay."], keywordHits: [], ai: true } };
  const back = unpackSaved<typeof old>(packSaved(old));
  assert.ok(back);
  assert.equal(restoredResult(back.result)?.risk, "high");
  const shot = { ...old.result, status: "ok", transcript: "Hello [name], pay by Western Union." };
  assert.equal(restoredResult(shot)?.transcript, shot.transcript);
  assert.equal(restoredResult({ ...old.result, error: "Network error" }), null);
  assert.equal(restoredResult({ notice: "unreadable" }), null);
  assert.equal(restoredResult({ risk: "maybe", summary: "", red_flags: [], next_steps: [] }), null);
  assert.equal(restoredResult(null), null);
});
