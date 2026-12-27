import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseSource, cleanDocs } from "../lib/checklistSync.ts";
import { phoneOpensApp, safeNext, shouldShowWelcome } from "../lib/supabase/config.ts";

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
  assert.equal(safeNext("https://evil.example"), "/start");
  assert.equal(safeNext("//evil.example"), "/start");
  assert.equal(safeNext("/\\evil.example"), "/start");
  assert.equal(safeNext(null), "/start");
});

const visit = (over: Partial<Parameters<typeof shouldShowWelcome>[0]> = {}) =>
  shouldShowWelcome({ path: "/", method: "GET", hasChoice: false, signedIn: false, isBot: false, isPhone: true, ua: "Mozilla/5.0 (iPhone)", ...over });

test("on a phone, a first visit to any page goes to the welcome page first", () => {
  assert.equal(visit(), true);
  assert.equal(visit({ path: "/ask" }), true);
  assert.equal(visit({ path: "/scam" }), true);
});

test("on a computer or tablet, / shows the landing page; entering the app shows the welcome page", () => {
  const desk = { isPhone: false, ua: "Mozilla/5.0 (Windows NT 10.0)" };
  assert.equal(visit(desk), false);
  assert.equal(visit({ ...desk, path: "/home" }), true);
  assert.equal(visit({ ...desk, path: "/ask" }), true);
  assert.equal(visit({ ...desk, path: "/privacy" }), false);
});

test("no welcome page once chosen, when signed in, or on the login and checklist pages", () => {
  assert.equal(visit({ hasChoice: true }), false);
  assert.equal(visit({ signedIn: true }), false);
  assert.equal(visit({ path: "/login" }), false);
  assert.equal(visit({ path: "/privacy" }), false); // Google review + visitors read it directly
  assert.equal(visit({ path: "/offline" }), false); // the service worker's fallback page
  assert.equal(visit({ path: "/timeline" }), false); // handled in the browser: shared links live in the #fragment
  assert.equal(visit({ method: "POST" }), false);
});

test("link previews and search engines still see the real page", () => {
  assert.equal(visit({ ua: "WhatsApp/2.23.20.0 A" }), false);
  assert.equal(visit({ ua: "facebookexternalhit/1.1" }), false);
  assert.equal(visit({ ua: "Mozilla/5.0 (compatible; Googlebot/2.1)" }), false);
  assert.equal(visit({ isBot: true }), false);
});

test("isAuthCode accepts 6 to 10 digits only", async () => {
  const { isAuthCode } = await import("../lib/supabase/config.ts");
  assert.equal(isAuthCode("123456"), true);
  assert.equal(isAuthCode("12345678"), true);
  assert.equal(isAuthCode("12345"), false);
  assert.equal(isAuthCode("12a456"), false);
  assert.equal(isAuthCode(""), false);
});

const phone = (over: Partial<Parameters<typeof phoneOpensApp>[0]> = {}) =>
  phoneOpensApp({ path: "/", method: "GET", isPhone: true, isBot: false, ua: "Mozilla/5.0 (iPhone)", ...over });

test("phones open the app from the main address; desktops, bots and other pages don't", () => {
  assert.equal(phone(), true);
  assert.equal(phone({ isPhone: false }), false);
  assert.equal(phone({ isBot: true }), false);
  assert.equal(phone({ ua: "WhatsApp/2.23 (iPhone)" }), false);
  assert.equal(phone({ path: "/privacy" }), false);
  assert.equal(phone({ path: "/home" }), false);
  assert.equal(phone({ method: "HEAD" }), false);
});
