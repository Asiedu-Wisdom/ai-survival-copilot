import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseSource, cleanDocs } from "../lib/checklistSync.ts";
import { safeNext } from "../lib/supabase/config.ts";

const remote = (updated: string) => ({ state: "abc", docs: {}, updated_at: updated });
const at = (iso: string) => Date.parse(iso);

test("first sign-in on a new device loads the account's checklist", () => {
  assert.equal(chooseSource({ code: null, updated: 0 }, remote("2026-12-01T10:00:00Z")), "remote");
});

test("first sign-in with a checklist only on this device uploads it", () => {
  assert.equal(chooseSource({ code: "xyz", updated: at("2026-12-01T10:00:00Z") }, null), "local");
});

test("the newer copy wins", () => {
  const local = { code: "xyz", updated: at("2026-12-10T10:00:00Z") };
  assert.equal(chooseSource(local, remote("2026-12-09T10:00:00Z")), "local");
  assert.equal(chooseSource(local, remote("2026-12-11T10:00:00Z")), "remote");
});

test("a device checklist from before this feature (no timestamp) loses to the account", () => {
  assert.equal(chooseSource({ code: "xyz", updated: 0 }, remote("2026-12-01T10:00:00Z")), "remote");
});

test("nothing anywhere: nothing to do", () => {
  assert.equal(chooseSource({ code: null, updated: 0 }, null), "none");
});

test("cleanDocs keeps only true ticks and survives bad data", () => {
  assert.deepEqual(cleanDocs({ "caf:rib": true, "caf:lease": false, "x:y": "yes" }), { "caf:rib": true });
  assert.deepEqual(cleanDocs(null), {});
  assert.deepEqual(cleanDocs(["caf:rib"]), {});
});

test("after sign-in we only redirect within the site", () => {
  assert.equal(safeNext("/timeline?task=caf"), "/timeline?task=caf");
  assert.equal(safeNext("https://evil.example"), "/timeline");
  assert.equal(safeNext("//evil.example"), "/timeline");
  assert.equal(safeNext("/\\evil.example"), "/timeline");
  assert.equal(safeNext(null), "/timeline");
});
