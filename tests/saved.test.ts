import { test } from "node:test";
import assert from "node:assert/strict";
import { packSaved, unpackSaved, SAVED_DAYS } from "../lib/saved.ts";

const day = 24 * 60 * 60 * 1000;
const t0 = Date.parse("2026-12-12T10:00:00Z");

test("saved results come back within the keep period", () => {
  const raw = packSaved([{ role: "user", content: "hi" }], t0);
  assert.deepEqual(unpackSaved(raw, t0 + (SAVED_DAYS - 1) * day), [{ role: "user", content: "hi" }]);
});

test("saved results expire after the keep period", () => {
  assert.equal(unpackSaved(packSaved("x", t0), t0 + (SAVED_DAYS + 1) * day), null);
});

test("broken or unknown data is ignored", () => {
  assert.equal(unpackSaved("not json", t0), null);
  assert.equal(unpackSaved(JSON.stringify({ v: 2, at: t0, data: 1 }), t0), null);
  assert.equal(unpackSaved(null, t0), null);
  assert.equal(unpackSaved(packSaved("x", t0 + 10 * day), t0), null);
});
