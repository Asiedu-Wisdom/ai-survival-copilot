import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { detectLang, isLang, missingKeys } from "../lib/i18n.ts";
import { LANDING, TOOLS } from "../components/landing/content.ts";
import { COPY as ASK } from "../app/(tools)/ask/ask.copy.ts";
import { T as RESOURCES } from "../app/(tools)/resources/resources.copy.ts";
import { T as TIMELINE } from "../app/(tools)/timeline/timeline.copy.ts";
import { COPY as ACCOUNT } from "../app/account/account.copy.ts";
import { COPY as LOGIN } from "../app/login/login.copy.ts";
import { COPY as ANSWER } from "../components/Answer.copy.ts";
import { COPY as FOOTER } from "../components/SiteFooter.copy.ts";
import { COPY as HEADER } from "../components/SiteHeader.copy.ts";
import { COPY as START } from "../app/(tools)/start/start.copy.ts";
import { COPY as JOURNEY } from "../modules/journey/journey.copy.ts";

const TABLES: Record<string, { en: unknown; fr: unknown }> = {
  landing: LANDING, ask: ASK, resources: RESOURCES, timeline: TIMELINE, account: ACCOUNT,
  login: LOGIN, answer: ANSWER, footer: FOOTER, header: HEADER, start: START, journey: JOURNEY,
};

for (const [name, table] of Object.entries(TABLES)) {
  test(`${name}: English and French have the same text keys, none empty`, () => {
    assert.deepEqual(missingKeys(table.en, table.fr), []);
  });
}

test("tool names exist in both languages", () => {
  for (const t of TOOLS) assert.ok(t.label.en.trim() && t.label.fr.trim(), t.href);
});

test("every copy file in the app is covered by this test", () => {
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (n.endsWith(".copy.ts")) found.push(p.replaceAll("\\", "/"));
    }
  };
  walk("app");
  walk("components");
  walk("modules");
  const self = readFileSync("tests/i18n.test.ts", "utf8");
  const untested = found.filter((f) => !self.includes(f.replace(/^/, "../")));
  assert.deepEqual(untested, [], "add these copy files to TABLES above");
});

test("missingKeys reports gaps, extra items and empty strings", () => {
  assert.deepEqual(missingKeys({ a: "x", b: { c: "y" } }, { a: "x", b: { c: "y" } }), []);
  assert.deepEqual(missingKeys({ a: "x", b: "y" }, { a: "x" }), ["b"]);
  assert.deepEqual(missingKeys({ l: ["a", "b"] }, { l: ["a"] }), ["l (length 2 vs 1)"]);
  assert.deepEqual(missingKeys({ a: "x" }, { a: " " }), ["a (empty)"]);
  assert.deepEqual(missingKeys({ f: () => "" }, { f: "text" }), ["f"]);
});

test("language detection: saved choice first, then the browser", () => {
  assert.equal(detectLang("fr", "en-GB"), "fr");
  assert.equal(detectLang(null, "fr-FR"), "fr");
  assert.equal(detectLang("de", "en-US"), "en");
  assert.equal(detectLang(undefined, undefined), "en");
  assert.equal(isLang("en"), true);
  assert.equal(isLang("EN"), false);
});

test("no stacked 'English / Français' strings left in the interface", () => {
  // The app now shows one language at a time. Allowed: aria labels for the language switch itself.
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx$/.test(n) && !p.includes("privacy") && !p.includes("offline")) {
        readFileSync(p, "utf8").split("\n").forEach((line, i) => {
          if (/[a-z.?!…] \/ [A-ZÀ-Ý][a-zà-ÿ']+ /.test(line) && !/Language \/ Langue/.test(line)) offenders.push(`${p}:${i + 1}`);
        });
      }
    }
  };
  walk("app");
  walk("components");
  assert.deepEqual(offenders, []);
});
