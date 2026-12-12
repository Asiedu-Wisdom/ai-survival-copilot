import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { PERSONAL_KEYS, PREFERENCE_KEYS, clearPersonalDeviceData } from "../lib/deviceData.ts";

const fakeStorage = (init: Record<string, string>) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => void m.delete(k), m };
};

test("clearing removes personal data and keeps preferences", () => {
  const s = fakeStorage({ "sc-timeline-v2": "x", "sc-docs": "{}", "sc-ask": "y", "sc-lang": "fr", "sc-city": "lille", other: "z" });
  const removed = clearPersonalDeviceData(s);
  assert.deepEqual(removed.sort(), ["sc-ask", "sc-docs", "sc-timeline-v2"]);
  assert.equal(s.m.get("sc-lang"), "fr");
  assert.equal(s.m.get("sc-city"), "lille");
  assert.equal(s.m.get("other"), "z");
});

test("every storage key the app uses is classified as personal or preference", () => {
  const known = new Set<string>([...PERSONAL_KEYS, ...PREFERENCE_KEYS, "sc-city-change", "sc-welcome-open"]); // last two: event names, not storage
  const found = new Set<string>();
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(name) && !name.endsWith(".generated.ts")) {
        for (const m of readFileSync(p, "utf8").matchAll(/"(sc-[a-z0-9-]+)"/g)) found.add(m[1]);
      }
    }
  };
  for (const d of ["app", "components", "lib", "modules"]) walk(d);
  const unknown = [...found].filter((k) => !known.has(k));
  assert.deepEqual(unknown, [], `new storage key(s) to classify in lib/deviceData.ts: ${unknown.join(", ")}`);
});
