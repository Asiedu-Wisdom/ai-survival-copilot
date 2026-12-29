// Encodes the checklist state into a short URL-safe string, so it can live in a link
// (bookmark, WhatsApp, other device) and be read by the calendar route. No server storage.
import type { Housing, Nationality, Profile, Status } from "../modules/journey/timeline.ts";
import { CITY_IDS, type CityId } from "./cities.ts";

export interface SavedState {
  profile: Profile;
  done: string[];
  lang: "en" | "fr";
  /** V2 statuses (share link v4). Absent or empty in older links. */
  inProgress?: string[];
  notApplicable?: string[];
}

const HOUSING: Housing[] = ["crous", "private", "homestay", "none"];
// Append only: links store the index, so reordering would change old links.
const NATIONALITY: Nationality[] = ["eu", "algerian", "other", "ghanaian"];
const STATUS: Status[] = ["vls-ts-student", "student-renewal", "aps", "talent", "other", "other-card"];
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
const pick = <T,>(list: T[], i: unknown, fallback: T): T => (typeof i === "number" && list[i] !== undefined ? list[i] : fallback);
const doneList = (d: unknown) => (Array.isArray(d) ? d.filter((x): x is string => typeof x === "string").slice(0, 50) : []);

/**
 * v3: [3, arrival, expiry, flags, housing, nationality, status, city, done[], lang]
 * v4: the same, then inProgress[], notApplicable[]. v3 is still written when those are empty,
 * so links from people who only tick tasks stay readable by older copies of the app.
 */
export function encodeState(s: SavedState): string {
  const p = s.profile;
  const flags = (p.hasBank ? 1 : 0) | (p.crousScholarship ? 2 : 0);
  const extra = s.inProgress?.length || s.notApplicable?.length;
  const fields = [p.arrivalDate, p.permitExpiry ?? "", flags, HOUSING.indexOf(p.housing), NATIONALITY.indexOf(p.nationality), STATUS.indexOf(p.status), CITY_IDS.indexOf(p.city), s.done, s.lang];
  return toB64Url(JSON.stringify(extra ? [4, ...fields, s.inProgress ?? [], s.notApplicable ?? []] : [3, ...fields]));
}

export function decodeState(raw: string | null | undefined): SavedState | null {
  if (!raw || raw.length > 2000) return null;
  try {
    const a = JSON.parse(fromB64Url(raw));
    if (!Array.isArray(a)) return null;
    if (a[0] === 3 || a[0] === 4) {
      const [version, arrival, expiry, flags, housing, nat, status, city, done, lang, inProgress, na] = a;
      if (typeof arrival !== "string" || !DATE.test(arrival)) return null;
      const v4 = version === 4 ? { inProgress: doneList(inProgress), notApplicable: doneList(na) } : {};
      return {
        ...v4,
        profile: {
          arrivalDate: arrival,
          permitExpiry: typeof expiry === "string" && DATE.test(expiry) ? expiry : undefined,
          hasBank: !!(flags & 1),
          crousScholarship: !!(flags & 2),
          housing: pick(HOUSING, housing, "crous"),
          nationality: pick(NATIONALITY, nat, "other"),
          status: pick(STATUS, status, "vls-ts-student"),
          city: pick<CityId>(CITY_IDS, city, "other"),
        },
        done: doneList(done),
        lang: lang === "fr" ? "fr" : "en",
      };
    }
    // Links made before the onboarding form: [arrival, expiry, flags(eu=1, algerian=2, scholarship=4), housing, done, lang]
    const [arrival, expiry, flags, housing, done, lang] = a;
    if (typeof arrival !== "string" || !DATE.test(arrival)) return null;
    return {
      profile: {
        arrivalDate: arrival,
        permitExpiry: typeof expiry === "string" && DATE.test(expiry) ? expiry : undefined,
        nationality: flags & 1 ? "eu" : flags & 2 ? "algerian" : "other",
        status: "vls-ts-student",
        crousScholarship: !!(flags & 4),
        housing: pick(HOUSING, housing, "crous"),
        hasBank: false,
        city: "lille",
      },
      done: doneList(done),
      lang: lang === "fr" ? "fr" : "en",
    };
  } catch {
    return null;
  }
}
