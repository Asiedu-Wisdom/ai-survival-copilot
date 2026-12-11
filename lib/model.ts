// Which Claude model the chat and Scam Checker use. Haiku 5.5 is about 40x cheaper than Opus 5.5
// per token; set CLAUDE_MODEL to try another model. `||` (not `??`) so an empty line in .env counts as unset.
export const MODEL = process.env.CLAUDE_MODEL?.trim() || "claude-haiku-5-5";

// Models where the API can retry a declined request on another model (server-side fallback).
// Haiku 5.5 has no server-side fallback, so we don't send the beta for it.
const FALLBACK_MODELS = /^claude-(opus-5|sonnet-5-5|fable-5|mythos-5)/;

/** Extra request params that turn on the server-side refusal fallback, when the model supports it. */
export function fallbackParams(model: string) {
  return FALLBACK_MODELS.test(model)
    ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
    : {};
}
