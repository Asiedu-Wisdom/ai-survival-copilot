// Encodes the checklist state into a short URL-safe string, so it can live in a link
// (bookmark, WhatsApp, other device) and be read by the calendar route. No server storage.
import type { Housing, Profile } from "./timeline";

export interface SavedState {
  profile: Profile;
  done: string[];
  lang: "en" | "fr";
}

const HOUSING: Housing[] = ["crous", "private", "hosted", "none"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function toB64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64Url(s: string): string {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeState(s: SavedState): string {
  const p = s.profile;
  // compact positional form: [arrival, expiry, flags, housing, done, lang]
  const flags = (p.euCitizen ? 1 : 0) | (p.algerian ? 2 : 0) | (p.crousScholarship ? 4 : 0);
  return toB64Url(JSON.stringify([p.arrivalDate, p.permitExpiry ?? "", flags, HOUSING.indexOf(p.housing), s.done, s.lang]));
}

export function decodeState(raw: string | null | undefined): SavedState | null {
  if (!raw || raw.length > 2000) return null;
  try {
    const [arrival, expiry, flags, housing, done, lang] = JSON.parse(fromB64Url(raw));
    if (typeof arrival !== "string" || !DATE.test(arrival)) return null;
    return {
      profile: {
        arrivalDate: arrival,
        permitExpiry: typeof expiry === "string" && DATE.test(expiry) ? expiry : undefined,
        euCitizen: !!(flags & 1),
        algerian: !!(flags & 2),
        crousScholarship: !!(flags & 4),
        housing: HOUSING[housing] ?? "crous",
      },
      done: Array.isArray(done) ? done.filter((d): d is string => typeof d === "string").slice(0, 50) : [],
      lang: lang === "fr" ? "fr" : "en",
    };
  } catch {
    return null;
  }
}
