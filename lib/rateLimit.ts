// Tiny in-memory limiter to protect the API budget during the free test phase.
// Resets when the server restarts; good enough for 10-20 testers.
const hits = new Map<string, number[]>();

export function allow(key: string, limit = Number(process.env.RATE_LIMIT_PER_HOUR ?? 30)): boolean {
  const now = Date.now();
  const windowStart = now - 60 * 60 * 1000;
  const recent = (hits.get(key) ?? []).filter((t) => t > windowStart);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}
