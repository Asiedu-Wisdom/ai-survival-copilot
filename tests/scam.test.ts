import { test } from "node:test";
import assert from "node:assert/strict";
import { keywordRisk, keywordScan, maxRisk } from "../lib/scam.ts";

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
