// Which URLs count as "our checked sources": every URL in knowledge/*.md, the city guide links in
// lib/cities.ts and the https links of the Resources places (data/resources.ts). Used to badge
// answer sources and to catch invented links.
// Small and dependency-free, so the browser can use it too.
import { KNOWLEDGE_URLS } from "./knowledge-urls.generated.ts";
import { CITIES } from "./cities.ts";
import { RESOURCES } from "../data/resources.ts";

/** Compares URLs loosely: http/https, "www.", a trailing slash, letter case of the host and a #fragment don't matter. */
export function normalizeUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const path = u.pathname.replace(/\/+$/, "");
    return `${host}${path}${u.search}`;
  } catch {
    return null;
  }
}

const cityUrls = JSON.stringify(CITIES).match(/https?:\/\/[^\s"')]+/g) ?? [];
const placeUrls = RESOURCES.map((r) => r.url).filter((u): u is string => !!u?.startsWith("https://"));

const KNOWN = new Set(
  [...KNOWLEDGE_URLS, ...cityUrls, ...placeUrls, "https://www.service-public.gouv.fr"]
    .map(normalizeUrl)
    .filter((u): u is string => u !== null),
);

/** True if the URL is one we have checked (knowledge base, city guides or Resources places). */
export function isKnownSource(url: string): boolean {
  const n = normalizeUrl(url);
  return n !== null && KNOWN.has(n);
}

/** The line that starts an answer's Sources section ("**Sources**", "## Sources:", "Sources officielles"…). */
export const SOURCES_HEADING = /^\s*(?:\*\*|#+\s*)?(?:sources?|sources officielles)\s*:?\s*(?:\*\*)?\s*:?\s*$/im;

/** Every distinct http(s) URL in a text, in order, without trailing punctuation. */
export function extractUrls(text: string): string[] {
  return [...new Set((text.match(/https?:\/\/[^\s)>\]"']+/g) ?? []).map((u) => u.replace(/[.,;:!?*_]+$/, "")))];
}

/** URLs in an answer's Sources section that are not in our checked sources (all URLs if there is no section). */
export function unknownSourcesIn(answer: string): string[] {
  const m = SOURCES_HEADING.exec(answer);
  return extractUrls(m ? answer.slice(m.index + m[0].length) : answer).filter((u) => !isKnownSource(u));
}
