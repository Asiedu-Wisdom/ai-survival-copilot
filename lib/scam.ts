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
}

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
    pattern: /\b(?!FR)[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}\b|foreign (bank )?account|compte (bancaire )?à l'étranger/,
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
