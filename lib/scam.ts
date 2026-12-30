// Scam checker: a fast keyword scan (works even without AI) plus the schema for the AI review.

export type Risk = "low" | "medium" | "high";

export interface RedFlag {
  flag: string;
  evidence: string; // short quote from the message
  why: string;
}

export interface ScamResult {
  risk: Risk;
  summary: string;
  red_flags: RedFlag[];
  next_steps: string[];
  /** Screenshot checks only: whether the model could read a housing message in the images. */
  status?: ImageStatus;
  /** Screenshot checks only: the landlord's or listing's words, with personal details masked. */
  transcript?: string;
}

export type ImageStatus = "ok" | "unreadable" | "not_housing";

interface Rule {
  id: string;
  pattern: RegExp;
  severity: Risk;
  label: { en: string; fr: string };
}

// Patterns are deliberately broad and bilingual. A hit is a hint, not a verdict.
export const RULES: Rule[] = [
  {
    id: "untraceable-payment",
    pattern: /western\s*union|money\s*gram|ria\s+money|transcash|\bpcs\b|neosurf|paysafecard|gift\s*cards?|cartes?\s*cadeaux?|itunes|google\s*play\s*card|bitcoin|\bcrypto|usdt|\bbtc\b/i,
    severity: "high",
    label: { en: "Asks for an untraceable payment (money transfer, gift card or crypto)", fr: "Demande un paiement intraçable (transfert d'argent, carte cadeau ou crypto)" },
  },
  {
    id: "abroad",
    pattern: /\b(abroad|out of (the )?country|overseas|(living|working|based|staying) in (the )?(uk|usa|us|england|london|spain|madrid|italy|rome|germany|berlin|canada|dubai|belgium|brussels|switzerland|ireland|dublin))\b|à l'étranger|hors de france|je suis (actuellement )?(en|au) (angleterre|espagne|italie|allemagne|canada|belgique)/i,
    severity: "medium",
    label: { en: "Landlord says they are abroad", fr: "Le propriétaire dit être à l'étranger" },
  },
  {
    id: "keys-by-post",
    pattern: /keys?\s+(by|via|through)\s+(post|mail|dhl|ups|fedex|courier)|send (you )?the keys|clés?\s+(par|via)\s+(la\s+)?(poste|courrier|colis|dhl|ups|fedex)|envoyer les clés/i,
    severity: "high",
    label: { en: "Keys sent by post / courier", fr: "Clés envoyées par la poste ou un transporteur" },
  },
  {
    id: "pay-before-visit",
    pattern: /(before|prior to)\s+(the\s+)?(visit|viewing|seeing)|without (a )?visit|no (need to )?visit|avant (la|toute) visite|sans visite|réserver.{0,30}(virement|paiement|acompte)/i,
    severity: "high",
    label: { en: "Money requested before a visit", fr: "Argent demandé avant une visite" },
  },
  {
    id: "platform-impersonation",
    pattern: /airbnb|booking\.com|leboncoin\s*(secure|sécurisé)|paiement sécurisé|secure payment|escrow|garantie (de )?paiement/i,
    severity: "medium",
    label: { en: "Mentions a 'secure payment' through a platform (often faked by scammers)", fr: "Parle d'un « paiement sécurisé » via une plateforme (souvent imité par les arnaqueurs)" },
  },
  {
    id: "urgency",
    pattern: /\burgent|asap|today only|many (other )?(people|students|applicants)|first (to|come)|immédiatement|rapidement|beaucoup de demandes|plusieurs candidats|dès aujourd'hui/i,
    severity: "low",
    label: { en: "Pressure or urgency", fr: "Pression ou urgence" },
  },
  {
    id: "documents-upfront",
    pattern: /(copy|scan|photo) of (your )?(passport|id|identity)|(copie|scan|photo) (de (votre|ton) )?(passeport|pièce d'identité|carte d'identité)/i,
    severity: "medium",
    label: { en: "Asks for ID documents early (identity theft risk)", fr: "Demande vos papiers d'identité très tôt (risque d'usurpation)" },
  },
  {
    id: "foreign-account",
    // Also the masked form "[IBAN GB]" the screenshot reader writes, keeping only the country code.
    pattern: /\b(?!FR)[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}\b|\[IBAN (?!FR\])[A-Z]{2}\]|foreign (bank )?account|compte (bancaire )?à l'étranger/,
    severity: "medium",
    label: { en: "Payment to a foreign bank account", fr: "Paiement sur un compte bancaire étranger" },
  },
];

export interface KeywordHit {
  id: string;
  severity: Risk;
  label: { en: string; fr: string };
  match: string;
}

export function keywordScan(text: string): KeywordHit[] {
  return RULES.flatMap((r) => {
    const m = text.match(r.pattern);
    return m ? [{ id: r.id, severity: r.severity, label: r.label, match: m[0] }] : [];
  });
}

const ORDER: Record<Risk, number> = { low: 0, medium: 1, high: 2 };
export function maxRisk(...risks: Risk[]): Risk {
  return risks.reduce((a, b) => (ORDER[b] > ORDER[a] ? b : a), "low" as Risk);
}

/** Risk from keywords alone: any high-severity hit, or 2+ medium hits, is high. */
export function keywordRisk(hits: KeywordHit[]): Risk {
  if (hits.some((h) => h.severity === "high")) return "high";
  const medium = hits.filter((h) => h.severity === "medium").length;
  if (medium >= 2) return "high";
  if (medium === 1) return "medium";
  return "low";
}

// ---------- Screenshots ----------

/** Vercel refuses request bodies over 4.5 MB: 3 images of at most 1.3 million base64 characters fit. */
export const MAX_IMAGES = 3;
export const MAX_IMAGE_CHARS = 1_300_000;

export type ImageCheck = { ok: true; images: string[] } | { ok: false; reason: "type" | "count" | "size" };

/**
 * Checks the screenshots a browser sent: base64 JPEG without the "data:" prefix. Anything else
 * is refused before the AI is called. A JPEG starts with the bytes FF D8 FF, "/9j/" in base64.
 */
export function checkImages(raw: unknown): ImageCheck {
  if (raw === undefined || raw === null) return { ok: true, images: [] };
  if (!Array.isArray(raw)) return { ok: false, reason: "type" };
  if (raw.length > MAX_IMAGES) return { ok: false, reason: "count" };
  for (const img of raw) {
    if (typeof img !== "string") return { ok: false, reason: "type" };
    if (img.length > MAX_IMAGE_CHARS) return { ok: false, reason: "size" };
    if (img.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(img) || !img.startsWith("/9j/")) return { ok: false, reason: "type" };
  }
  return { ok: true, images: raw as string[] };
}

/** True when the text is only one or more links: we can't open them, so there is nothing to check. */
export function isLinkOnly(text: string): boolean {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length > 0 && words.every((w) => /^(https?:\/\/|www\.)\S+$/i.test(w));
}

/** What the page shows instead of a risk card: nothing was judged, so never "no warning signs". */
export type ScamNotice = "unread" | "unreadable" | "not_housing" | "link";

/**
 * A check saved on this device (lib/saved.ts). Older saves have no status or transcript and still
 * load; anything without the basic fields is dropped. Notices and errors are never restored.
 */
export function restoredResult<T extends ScamResult>(raw: unknown): T | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<ScamResult> & { error?: unknown; notice?: unknown };
  if (r.error || r.notice) return null;
  if (r.risk !== "low" && r.risk !== "medium" && r.risk !== "high") return null;
  if (!Array.isArray(r.red_flags) || !Array.isArray(r.next_steps) || typeof r.summary !== "string") return null;
  if (r.transcript !== undefined && typeof r.transcript !== "string") return null;
  return raw as T;
}

export const SCAM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["risk", "summary", "red_flags", "next_steps"],
  properties: {
    risk: { type: "string", enum: ["low", "medium", "high"] },
    summary: { type: "string", description: "One or two sentences, in the user's language." },
    red_flags: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["flag", "evidence", "why"],
        properties: {
          flag: { type: "string", description: "Short name of the red flag." },
          evidence: { type: "string", description: "Short exact quote from the message, or empty if it is about something missing." },
          why: { type: "string", description: "Why this is suspicious, one sentence." },
        },
      },
    },
    next_steps: { type: "array", items: { type: "string" }, description: "2 to 4 concrete safe actions." },
  },
} as const;

const MASK = "Replace names with [name], phone numbers with [phone], emails with [email], street numbers with [number], ID or passport numbers with [ID number], and an IBAN with [IBAN XX] keeping only its two-letter country code (for example [IBAN GB]).";

/** Screenshot checks: the text schema plus whether the images could be read, and what they say. */
export const SCAM_IMAGE_SCHEMA = {
  ...SCAM_SCHEMA,
  required: ["status", "transcript", ...SCAM_SCHEMA.required],
  properties: {
    status: {
      type: "string",
      enum: ["ok", "unreadable", "not_housing"],
      description: "unreadable: the words can't be read. not_housing: no housing listing or landlord message in the images.",
    },
    transcript: {
      type: "string",
      description:
        "The landlord's or the listing's own words, in the original language, in reading order. Leave out the student's replies and the site's or app's own interface text (menus, buttons, badges such as 'paiement sécurisé', adverts). " + MASK + " Empty unless status is ok.",
    },
    ...SCAM_SCHEMA.properties,
  },
} as const;
