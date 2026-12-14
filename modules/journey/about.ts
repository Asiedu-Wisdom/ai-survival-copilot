// What onboarding (/start) learns beyond the checklist profile: where the student is in their
// move, where they live now, their school and start date, and which answers were guessed
// ("not sure yet" or skipped). Kept on the device (sc-journey) and in student_profiles.
// Not put in share links: those carry only what the checklist needs.

export const PATHWAYS = ["in_france", "exchange", "independent", "unsure"] as const;
/** in_france: already in France. exchange / independent: coming soon. unsure: not decided yet. */
export type Pathway = (typeof PATHWAYS)[number];

/** Answers that can be guessed. Each guess is shown on the Profile page, so it can be corrected. */
export const GUESSABLE = ["nationality", "status", "city", "situation", "arrival"] as const;
export type Guessable = (typeof GUESSABLE)[number];

export interface About {
  pathway?: Pathway;
  /** ISO 3166-1 alpha-2, for students who don't live in France yet. */
  residenceCountry?: string;
  institution?: string;
  /** YYYY-MM-DD */
  studyStart?: string;
  guessed?: Guessable[];
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Keeps only well-formed values, so a damaged copy can't break the app. */
export function cleanAbout(raw: unknown): About {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const r = raw as Record<string, unknown>;
  const out: About = {};
  if ((PATHWAYS as readonly unknown[]).includes(r.pathway)) out.pathway = r.pathway as Pathway;
  if (typeof r.residenceCountry === "string" && /^[A-Z]{2}$/.test(r.residenceCountry)) out.residenceCountry = r.residenceCountry;
  if (typeof r.institution === "string" && r.institution.trim()) out.institution = r.institution.trim().slice(0, 200);
  if (typeof r.studyStart === "string" && DATE.test(r.studyStart)) out.studyStart = r.studyStart;
  if (Array.isArray(r.guessed)) {
    const g = GUESSABLE.filter((x) => (r.guessed as unknown[]).includes(x));
    if (g.length) out.guessed = g;
  }
  return out;
}

/** True when the student isn't in France yet (or hasn't said). */
export const comingSoon = (a: About) => a.pathway === "exchange" || a.pathway === "independent" || a.pathway === "unsure";
