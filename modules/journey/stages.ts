// The stages of a student's journey and the template that places each task in one.
// Rules for *what* a task says and *when* it is due stay in timeline.ts; this file only orders them.

import { PRE_DEPARTURE_STAGES } from "./predeparture.ts";
import { ABROAD_STAGES } from "./abroad.ts";

type L = { en: string; fr: string };

/** Every stage V2 will use, in journey order. Ids are stable: progress and links refer to them. */
export const STAGE_IDS = [
  "explore",
  "apply",
  "campus-france",
  "admission",
  "visa",
  "pre-departure",
  "travel",
  "arrival",
  "settle-in",
  "this-year",
  "student-life",
] as const;
export type StageId = (typeof STAGE_IDS)[number];

export const STAGE_LABELS: Record<StageId, L> = {
  explore: { en: "Explore your options", fr: "Explorer vos options" },
  apply: { en: "Apply", fr: "Candidater" },
  "campus-france": { en: "Campus France", fr: "Campus France" },
  admission: { en: "Admission", fr: "Admission" },
  visa: { en: "Student visa", fr: "Visa étudiant" },
  "pre-departure": { en: "Before you leave", fr: "Avant le départ" },
  travel: { en: "Travel to France", fr: "Voyage vers la France" },
  arrival: { en: "First weeks in France", fr: "Premières semaines en France" },
  "settle-in": { en: "Settle in", fr: "S'installer" },
  "this-year": { en: "This year in France", fr: "Cette année en France" },
  "student-life": { en: "During your studies", fr: "Pendant vos études" },
};

export interface JourneyTemplate {
  id: string;
  /** Raise when tasks are added, removed or moved. Progress is kept per task id, so a new version never loses it. */
  version: number;
  stages: StageId[];
  /** Which stage each task id belongs to. Every id buildTimeline can return must be listed. */
  taskStage: Record<string, StageId>;
  /** Ids used by an earlier version and no longer produced. Never reuse one for a different task. */
  retiredTaskIds: string[];
}

/**
 * Students in France: the V1 checklist split into stages, plus the steps added since. Task ids are the
 * V1 ids, so existing progress and share links keep working. Settled students (a card, not a first-year
 * visa) see their "arrival" and "settle-in" steps under "this-year" instead (engine.ts).
 */
export const IN_FRANCE: JourneyTemplate = {
  id: "in-france",
  version: 2,
  stages: ["arrival", "settle-in", "this-year", "student-life"],
  taskStage: {
    housing: "arrival",
    "attestation-hebergement": "arrival",
    phone: "arrival",
    transport: "arrival",
    "visa-validation": "arrival",
    "residence-certificate": "arrival",
    work: "arrival",
    bank: "settle-in",
    cvec: "settle-in",
    health: "settle-in",
    "carte-vitale": "settle-in",
    caf: "settle-in",
    "home-insurance": "settle-in",
    "civil-liability": "settle-in",
    renewal: "student-life",
    "aps-change-status": "student-life",
    "tax-return": "student-life",
  },
  retiredTaskIds: [],
};

/**
 * Students in Ghana coming to France: Études en France, admission and visa first (predeparture.ts),
 * then the same in-France steps, with the same ids so progress carries over after arrival.
 */
export const FROM_GHANA: JourneyTemplate = {
  id: "from-ghana",
  version: 1,
  stages: ["apply", "admission", "visa", ...IN_FRANCE.stages],
  taskStage: { ...PRE_DEPARTURE_STAGES, ...IN_FRANCE.taskStage },
  retiredTaskIds: [],
};

/**
 * Students coming to France from any other country, and EU, EEA and Swiss citizens (abroad.ts): their
 * route decides the steps before departure, then the same in-France steps, with the same ids.
 */
export const FROM_ABROAD: JourneyTemplate = {
  id: "from-abroad",
  version: 1,
  stages: ["apply", "admission", "visa", "pre-departure", ...IN_FRANCE.stages],
  taskStage: { ...ABROAD_STAGES, ...IN_FRANCE.taskStage },
  retiredTaskIds: [],
};

/**
 * Every version a template has had, oldest first. Add the new one here when a version is raised.
 * Earlier lists are written out by hand: they must not change when the live template does.
 */
export const TEMPLATE_HISTORY: Record<string, { version: number; taskIds: string[] }[]> = {
  "in-france": [
    {
      version: 1,
      taskIds: ["housing", "attestation-hebergement", "phone", "transport", "visa-validation", "residence-certificate", "work", "bank", "cvec", "health", "carte-vitale", "caf", "renewal", "aps-change-status"],
    },
    { version: 2, taskIds: Object.keys(IN_FRANCE.taskStage) },
  ],
  "from-ghana": [{ version: 1, taskIds: Object.keys(FROM_GHANA.taskStage) }],
  "from-abroad": [{ version: 1, taskIds: Object.keys(FROM_ABROAD.taskStage) }],
};

export const TEMPLATES: Record<string, JourneyTemplate> = { [IN_FRANCE.id]: IN_FRANCE, [FROM_GHANA.id]: FROM_GHANA, [FROM_ABROAD.id]: FROM_ABROAD };
