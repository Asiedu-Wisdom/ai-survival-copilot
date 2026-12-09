// Local guide data. Only facts we could check against official or operator sites go here.
// Anything approximate must be labelled as such in the text. Update `lastChecked` when you re-verify.

export type CityId = "lille" | "paris" | "lyon" | "marseille" | "toulouse" | "other";

export interface CityGuide {
  id: CityId;
  name: string;
  departement: string;
  prefecture: { name: string; url: string };
  crous: { name: string; url: string };
  caf: string;
  transport: { network: string; studentPass: { en: string; fr: string }; url: string };
  rentControl: boolean | null; // null = unknown / check
  tips: { en: string; fr: string }[];
  lastChecked: string;
}

const PREF_NOTE = {
  en: "Student permits are filed online on ANEF; the préfecture only calls you in for fingerprints or to collect your card. Don't go without an appointment.",
  fr: "Les titres étudiants se demandent en ligne sur l'ANEF ; la préfecture vous convoque seulement pour les empreintes ou la remise du titre. N'y allez pas sans rendez-vous.",
};

export const CITIES: Record<CityId, CityGuide> = {
  lille: {
    id: "lille",
    name: "Lille / Roubaix / Tourcoing",
    departement: "Nord (59)",
    prefecture: { name: "Préfecture du Nord, 12-14 rue Jean sans Peur, Lille", url: "https://www.nord.gouv.fr" },
    crous: { name: "Crous Lille Nord-Pas de Calais", url: "https://www.lescrous.fr" },
    caf: "CAF du Nord",
    transport: {
      network: "Ilévia (metro, tram, bus)",
      studentPass: { en: "Reduced subscription for under-26s; Pass Pass card.", fr: "Abonnement réduit pour les moins de 26 ans ; carte Pass Pass." },
      url: "https://www.ilevia.fr",
    },
    rentControl: true,
    tips: [
      PREF_NOTE,
      { en: "Rents are capped by law in Lille, Hellemmes and Lomme. Roubaix and Tourcoing are not covered.", fr: "Les loyers sont encadrés à Lille, Hellemmes et Lomme. Roubaix et Tourcoing ne sont pas concernés." },
      { en: "Université de Lille students: the Maison Internationale (Cité Scientifique, building A4) helps with permit files and housing problems. maison-internationale@univ-lille.fr", fr: "Étudiants de l'Université de Lille : la Maison Internationale (Cité Scientifique, bât. A4) aide pour les titres de séjour et le logement. maison-internationale@univ-lille.fr" },
      { en: "Metro line 2 and the tram link Lille with Roubaix and Tourcoing.", fr: "La ligne 2 du métro et le tram relient Lille à Roubaix et Tourcoing." },
    ],
    lastChecked: "2026-12-09",
  },
  paris: {
    id: "paris",
    name: "Paris",
    departement: "Paris (75)",
    prefecture: { name: "Préfecture de police de Paris (foreign residents)", url: "https://www.prefecturedepolice.interieur.gouv.fr" },
    crous: { name: "Crous de Paris", url: "https://www.lescrous.fr" },
    caf: "CAF de Paris",
    transport: {
      network: "Île-de-France Mobilités (metro, RER, bus, tram)",
      studentPass: { en: "Imagine R Étudiant: yearly student pass, much cheaper than Navigo; reduced again for scholarship holders.", fr: "Imagine R Étudiant : forfait annuel étudiant, bien moins cher que le Navigo ; encore réduit pour les boursiers." },
      url: "https://www.iledefrance-mobilites.fr/imagine-r",
    },
    rentControl: true,
    tips: [
      PREF_NOTE,
      { en: "In Paris, residence permits are handled by the Préfecture de police, not a regular préfecture. Suburbs depend on their own département's préfecture.", fr: "À Paris, les titres de séjour relèvent de la Préfecture de police. En banlieue, c'est la préfecture de votre département." },
      { en: "Rents are capped in Paris: check any listing with the official rent simulator before signing.", fr: "Les loyers sont encadrés à Paris : vérifiez toute annonce avec le simulateur officiel avant de signer." },
      { en: "Housing scams are especially common in Paris. Never pay before visiting and signing.", fr: "Les arnaques au logement sont très fréquentes à Paris. Ne payez jamais avant d'avoir visité et signé." },
    ],
    lastChecked: "2026-12-09",
  },
  lyon: {
    id: "lyon",
    name: "Lyon / Villeurbanne",
    departement: "Rhône (69)",
    prefecture: { name: "Préfecture du Rhône", url: "https://www.rhone.gouv.fr" },
    crous: { name: "Crous de Lyon", url: "https://www.lescrous.fr" },
    caf: "CAF du Rhône",
    transport: {
      network: "TCL (metro, tram, bus)",
      studentPass: { en: "Reduced subscriptions for students and under-26s.", fr: "Abonnements réduits pour étudiants et moins de 26 ans." },
      url: "https://www.tcl.fr",
    },
    rentControl: true,
    tips: [
      PREF_NOTE,
      { en: "Rents are capped in Lyon and Villeurbanne.", fr: "Les loyers sont encadrés à Lyon et Villeurbanne." },
    ],
    lastChecked: "2026-12-09",
  },
  marseille: {
    id: "marseille",
    name: "Marseille / Aix-en-Provence",
    departement: "Bouches-du-Rhône (13)",
    prefecture: { name: "Préfecture des Bouches-du-Rhône", url: "https://www.bouches-du-rhone.gouv.fr" },
    crous: { name: "Crous Aix-Marseille-Avignon", url: "https://www.lescrous.fr" },
    caf: "CAF des Bouches-du-Rhône",
    transport: {
      network: "RTM (metro, tram, bus)",
      studentPass: { en: "Reduced subscriptions for students and under-26s.", fr: "Abonnements réduits pour étudiants et moins de 26 ans." },
      url: "https://www.rtm.fr",
    },
    rentControl: null,
    tips: [
      PREF_NOTE,
      { en: "Rent control: Marseille asked to join the scheme, but we couldn't confirm it is in force. Check on service-public.gouv.fr.", fr: "Encadrement des loyers : Marseille l'a demandé, mais nous n'avons pas pu confirmer qu'il s'applique. Vérifiez sur service-public.gouv.fr." },
      { en: "Aix-en-Provence and Marseille students share the same Crous.", fr: "Les étudiants d'Aix et de Marseille dépendent du même Crous." },
    ],
    lastChecked: "2026-12-09",
  },
  toulouse: {
    id: "toulouse",
    name: "Toulouse",
    departement: "Haute-Garonne (31)",
    prefecture: { name: "Préfecture de la Haute-Garonne", url: "https://www.haute-garonne.gouv.fr" },
    crous: { name: "Crous Toulouse-Occitanie", url: "https://www.lescrous.fr" },
    caf: "CAF de la Haute-Garonne",
    transport: {
      network: "Tisséo (metro, tram, bus)",
      studentPass: { en: "Reduced subscriptions for students and under-26s.", fr: "Abonnements réduits pour étudiants et moins de 26 ans." },
      url: "https://www.tisseo.fr",
    },
    rentControl: false,
    tips: [
      PREF_NOTE,
      { en: "Rents are not capped by law in Toulouse (as of Dec 2026), so compare several listings.", fr: "Les loyers ne sont pas encadrés à Toulouse (déc. 2026) : comparez plusieurs annonces." },
    ],
    lastChecked: "2026-12-09",
  },
  other: {
    id: "other",
    name: "Other city",
    departement: "",
    prefecture: { name: "Your département's préfecture", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2231" },
    crous: { name: "Your regional Crous", url: "https://www.etudiant.gouv.fr" },
    caf: "Your département's CAF",
    transport: {
      network: "Your local network",
      studentPass: { en: "Most cities offer student or under-26 prices.", fr: "La plupart des villes proposent des tarifs étudiants ou moins de 26 ans." },
      url: "https://www.service-public.gouv.fr",
    },
    rentControl: null,
    tips: [PREF_NOTE],
    lastChecked: "2026-12-09",
  },
};

export const CITY_IDS = Object.keys(CITIES) as CityId[];

export function isCityId(v: unknown): v is CityId {
  return typeof v === "string" && v in CITIES;
}

/** Plain-text block injected into the chat/scam prompts for the selected city. */
export function cityPromptBlock(id: CityId): string {
  const c = CITIES[id];
  if (id === "other") return "The student has not chosen one of our covered cities. Give national guidance and tell them to check their local préfecture, Crous and CAF.";
  return [
    `The student lives in or near ${c.name} (${c.departement}). Local facts you may use:`,
    `- Préfecture: ${c.prefecture.name} (${c.prefecture.url})`,
    `- Crous: ${c.crous.name} (${c.crous.url})`,
    `- CAF: ${c.caf}`,
    `- Transport: ${c.transport.network}. ${c.transport.studentPass.en} (${c.transport.url})`,
    `- Rent control: ${c.rentControl === true ? "yes, rents are capped" : c.rentControl === false ? "no" : "unconfirmed, tell them to check"}`,
    ...c.tips.map((t) => `- ${t.en}`),
    "Do not invent other local facts such as waiting times, office hours or which bank is best.",
  ].join("\n");
}
