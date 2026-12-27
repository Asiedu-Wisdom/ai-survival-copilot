import { test } from "node:test";
import assert from "node:assert/strict";
import { avatarUrl, dayPart, displayName, firstName, initial } from "../lib/userName.ts";

test("display name: chosen name, then Google name, then the email before the @", () => {
  assert.equal(displayName({ email: "wise@x.com", user_metadata: { display_name: " Wise A ", full_name: "Wisdom Asiedu" } }), "Wise A");
  assert.equal(displayName({ email: "wise@x.com", user_metadata: { full_name: "Wisdom Asiedu", name: "W" } }), "Wisdom Asiedu");
  assert.equal(displayName({ email: "wise@x.com", user_metadata: { name: "W" } }), "W");
  assert.equal(displayName({ email: "wise.a@x.com", user_metadata: { display_name: "  " } }), "wise.a");
  assert.equal(displayName(null), "");
});

test("first name, initial and picture", () => {
  const u = { email: "a@x.com", user_metadata: { full_name: "élodie Martin", picture: "https://p/1.png" } };
  assert.equal(firstName(u), "élodie");
  assert.equal(initial(u), "É");
  assert.equal(avatarUrl(u), "https://p/1.png");
  assert.equal(avatarUrl({ user_metadata: {} }), undefined);
  assert.equal(initial(null), "");
});

test("greeting part of the day", () => {
  assert.equal(dayPart(8), "morning");
  assert.equal(dayPart(12), "afternoon");
  assert.equal(dayPart(17), "afternoon");
  assert.equal(dayPart(18), "evening");
});

test("display name from Settings: trimmed, spaces collapsed, 60 characters at most", async () => {
  const { cleanDisplayName } = await import("../lib/userName.ts");
  assert.equal(cleanDisplayName("  Wise   Asiedu "), "Wise Asiedu");
  assert.equal(cleanDisplayName("   "), "");
  assert.equal(cleanDisplayName("x".repeat(80)).length, 60);
});

test("appearance: saved choice wins, otherwise follow the device", async () => {
  const { resolveDark, isThemeChoice } = await import("../lib/theme.ts");
  assert.equal(resolveDark("dark", false), true);
  assert.equal(resolveDark("light", true), false);
  assert.equal(resolveDark("system", true), true);
  assert.equal(resolveDark(null, true), false); // no choice yet: light, even on a dark device
  assert.equal(resolveDark(undefined, true), false);
  assert.equal(resolveDark("system", false), false);
  assert.equal(resolveDark("purple", true), false);
  assert.equal(isThemeChoice("system"), true);
});
