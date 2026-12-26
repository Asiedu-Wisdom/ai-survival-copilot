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
