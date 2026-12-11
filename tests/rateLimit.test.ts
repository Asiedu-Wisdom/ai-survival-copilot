import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { allow, clientIp, _resetMemory } from "../lib/rateLimit.ts";
import { MODEL, fallbackParams } from "../lib/model.ts";

const HOUR = 60 * 60 * 1000;
const T0 = Date.UTC(2026, 11, 11, 10, 0, 0);

beforeEach(() => {
  _resetMemory();
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.KV_REST_API_URL;
  process.env.RATE_LIMIT_PER_HOUR = "3";
  process.env.DAILY_AI_LIMIT = "5";
});

test("a visitor is blocked after RATE_LIMIT_PER_HOUR, then allowed again next hour", async () => {
  for (let i = 0; i < 3; i++) assert.deepEqual(await allow("chat:a", T0 + i), { ok: true });
  assert.deepEqual(await allow("chat:a", T0 + 10), { ok: false, reason: "visitor" });
  assert.deepEqual(await allow("chat:a", T0 + HOUR), { ok: true });
});

test("visitors and tools are counted separately", async () => {
  for (let i = 0; i < 3; i++) await allow("chat:a", T0);
  assert.deepEqual(await allow("chat:b", T0), { ok: true });
  assert.deepEqual(await allow("scam:a", T0), { ok: true });
});

test("the site-wide daily cap stops everyone, and blocked visitors don't count toward it", async () => {
  for (let i = 0; i < 4; i++) await allow("chat:a", T0); // 3 allowed + 1 blocked by the visitor limit
  assert.deepEqual(await allow("chat:b", T0), { ok: true }); // site total: 4
  assert.deepEqual(await allow("chat:c", T0), { ok: true }); // site total: 5
  assert.deepEqual(await allow("chat:d", T0), { ok: false, reason: "site" });
});

test("empty env values fall back to the defaults instead of blocking everything", async () => {
  process.env.RATE_LIMIT_PER_HOUR = "";
  process.env.DAILY_AI_LIMIT = "";
  for (let i = 0; i < 30; i++) assert.deepEqual(await allow("chat:a", T0), { ok: true });
  assert.deepEqual(await allow("chat:a", T0), { ok: false, reason: "visitor" });
});

test("clientIp takes the first forwarded address", () => {
  assert.equal(clientIp(new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 10.0.0.1" } })), "1.2.3.4");
  assert.equal(clientIp(new Request("http://x")), "local");
});

test("default model is Haiku 5.5, which gets no fallback beta; Sonnet/Opus 5.5 do", () => {
  assert.equal(MODEL, "claude-haiku-5-5");
  assert.deepEqual(fallbackParams("claude-haiku-5-5"), {});
  assert.deepEqual(fallbackParams("claude-sonnet-5-5"), { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
  assert.deepEqual(fallbackParams("claude-opus-5-5"), { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
});
