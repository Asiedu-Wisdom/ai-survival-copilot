// Rate limits that protect the API budget.
//
// Two limits per request:
//   - per visitor: RATE_LIMIT_PER_HOUR requests per hour (default 30), per tool
//   - for the whole site: DAILY_AI_LIMIT AI requests per day (default 2000), a hard budget cap
//
// With Upstash Redis configured (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, or the
// KV_REST_API_URL + KV_REST_API_TOKEN that Vercel's Upstash integration sets), the counts are
// shared by every server instance. Without it, each instance counts on its own in memory,
// which is fine locally but weak on Vercel, where instances come and go.

export type LimitResult = { ok: true } | { ok: false; reason: "visitor" | "site" };

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// `||` so an empty value in .env falls back to the default instead of becoming 0.
const perHour = () => Number(process.env.RATE_LIMIT_PER_HOUR || 30);
const perDay = () => Number(process.env.DAILY_AI_LIMIT || 2000);

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}

// --- In-memory fallback: fixed windows, pruned so the map can't grow forever. ---
const memory = new Map<string, { count: number; expires: number }>();

function memoryIncr(key: string, ttlMs: number, now: number): number {
  if (memory.size > 10_000) {
    for (const [k, v] of memory) if (v.expires <= now) memory.delete(k);
  }
  const entry = memory.get(key);
  if (!entry || entry.expires <= now) {
    memory.set(key, { count: 1, expires: now + ttlMs });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

// --- Shared counter in Upstash Redis (REST API, no extra dependency). ---
async function redisIncr(cfg: { url: string; token: string }, key: string, ttlMs: number): Promise<number> {
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
    body: JSON.stringify([
      ["INCR", key],
      ["PEXPIRE", key, String(ttlMs), "NX"],
    ]),
    cache: "no-store",
    signal: AbortSignal.timeout(2000),
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  const [incr] = (await res.json()) as { result?: number; error?: string }[];
  if (typeof incr?.result !== "number") throw new Error(incr?.error ?? "Upstash: bad response");
  return incr.result;
}

let warnedNoStore = false;

async function incr(key: string, ttlMs: number, now: number): Promise<number> {
  const cfg = redisConfig();
  if (!cfg && process.env.NODE_ENV === "production" && !warnedNoStore) {
    // Not fatal (the AI tools keep working), but the limits only hold per server instance.
    warnedNoStore = true;
    console.error(
      "rate limit: no Upstash/KV store configured in production. Limits are per instance and reset often. " +
        "Set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (or connect Upstash in Vercel).",
    );
  }
  if (cfg) {
    try {
      return await redisIncr(cfg, key, ttlMs);
    } catch (err) {
      // Redis down: keep serving with the per-instance limit rather than blocking everyone.
      console.error("rate limit: Redis unavailable, using memory", err);
    }
  }
  return memoryIncr(key, ttlMs, now);
}

/**
 * Counts one AI request for `visitor` (e.g. "chat:1.2.3.4") and says whether it may go ahead.
 * The site-wide daily count only grows for requests that passed the visitor limit.
 */
export async function allow(visitor: string, now = Date.now()): Promise<LimitResult> {
  const hour = Math.floor(now / HOUR);
  if ((await incr(`rl:v:${visitor}:${hour}`, HOUR, now)) > perHour()) return { ok: false, reason: "visitor" };

  const day = Math.floor(now / DAY);
  if ((await incr(`rl:site:${day}`, DAY, now)) > perDay()) return { ok: false, reason: "site" };

  return { ok: true };
}

/** The visitor's IP. On Vercel, x-forwarded-for is set by the platform, not the browser. */
export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/** For tests only. */
export function _resetMemory() {
  memory.clear();
}
