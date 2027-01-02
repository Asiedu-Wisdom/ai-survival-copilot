// Which before-departure procedure applies, by country of residence (ISO 3166-1 alpha-2).
// Sources and check dates: docs/research/PRE_DEPARTURE_ALL_COUNTRIES.md.
type L = { en: string; fr: string };

export const COUNTRIES_CHECKED = "2027-01-02";
const cf = (sub: string) => `https://www.${sub}.campusfrance.org`;

/** Campus France's own page with the list of countries; used when a country has no local site. */
export const EEF_LIST = "https://www.campusfrance.org/en/application-etudes-en-france-procedure";

/**
 * Residents go through Études en France: the 75 countries and territories on Campus France's list
 * (updated 8 Dec 2026), plus Macau, which Campus France Hong Kong covers. Value: local site.
 */
export const EEF: Record<string, string> = {
  // Africa
  ZA: cf("southafrica"), AO: cf("angola"), BJ: cf("benin"), BF: cf("burkina"), BI: cf("burundi"), CM: cf("cameroun"),
  CF: cf("centrafrique"), KM: cf("comores"), CG: cf("congobrazzaville"), CD: cf("rdc"), CI: cf("ivoire"), DJ: cf("djibouti"),
  ET: EEF_LIST, GA: cf("gabon"), GH: cf("ghana"), GN: cf("guinee"), KE: cf("kenya"), MG: cf("madagascar"), ML: cf("mali"),
  MU: cf("maurice"), MR: cf("mauritanie"), NG: cf("nigeria"), RW: cf("rwanda"), SN: cf("senegal"), TD: cf("tchad"), TG: cf("togo"),
  // North Africa and Middle East
  DZ: cf("algerie"), SA: cf("arabiesaoudite"), BH: EEF_LIST, EG: cf("egypte"), AE: cf("uae"), IQ: cf("irak"), IR: EEF_LIST,
  IL: cf("israel"), JO: EEF_LIST, KW: cf("koweit"), LB: cf("liban"), MA: cf("maroc"), QA: EEF_LIST, TN: cf("tunisie"),
  // Asia
  BD: cf("bangladesh"), MM: EEF_LIST, KH: cf("cambodge"), CN: cf("chine"), KR: cf("coree"), HK: cf("hongkong"), MO: cf("hongkong"),
  IN: cf("inde"), ID: cf("indonesia"), JP: cf("japon"), MY: "https://my.ambafrance.org/-STUDY-IN-FRANCE-", NP: cf("nepal"),
  PK: cf("pakistan"), SG: cf("singapour"), TW: cf("taiwan"), TH: cf("thailande"), VN: cf("vietnam"),
  // Americas
  AR: cf("argentine"), BO: cf("bolivie"), BR: cf("bresil"), CA: cf("canada"), CL: cf("chili"), CO: cf("colombie"), EC: cf("equateur"),
  US: cf("usa"), HT: "https://ht.ambafrance.org/Campus-France", MX: cf("mexique"), PE: cf("peru"), DO: cf("republique-dominicaine"),
  // Europe and Caucasus
  AM: cf("armenie"), AZ: cf("azerbaidjan"), GE: EEF_LIST, GB: cf("uk"), RU: cf("russie"), TR: cf("turquie"), UA: cf("ukraine"),
};

/** Official sources disagree (Niger), so the app says so instead of choosing. */
export const UNCLEAR = ["NE"];

/** Countries outside the procedure that have a local Campus France site. */
export const OTHER_SITES: Record<string, string> = {
  AU: cf("australie"), KZ: cf("kazakhstan"), KG: cf("kirghizstan"), UZ: cf("ouzbekistan"), PH: cf("philippines"), LK: cf("srilanka"),
  BY: cf("bielorussie"), RS: cf("serbie"), OM: cf("oman"), CR: cf("amerique-centrale"), CU: cf("cuba"), PY: cf("paraguay"),
  UY: cf("uruguay"), VE: cf("venezuela"), NE: cf("niger"),
};

/** What each country's own Campus France page says. Only pages that were read. Nothing here is guessed. */
export interface LocalFact { fee: L; url: string; note?: L; /** Deadline for 2nd/3rd year and Master's, 2027/2028. */ until?: string }
const f = (en: string, fr: string, url: string, more: Partial<LocalFact> = {}): LocalFact => ({ fee: { en, fr }, url, ...more });

export const LOCAL: Record<string, LocalFact> = {
  DZ: f("20,000 DZD (10,000 DZD in some cases)", "20 000 DZD (10 000 DZD dans certains cas)", "https://www.francealumni.fr/global/gene/link.php?doc_id=2451&edit_lang=fr"),
  BD: f("12,170 BDT", "12 170 BDT", cf("bangladesh") + "/en/etudes-en-france-2026-2027-campaign", { until: "2027-01-15" }),
  BJ: f("70,000 FCFA", "70 000 FCFA", cf("benin") + "/la-procedure-de-candidatures-classiques-2026-2027"),
  BR: f("R$600", "600 R$", cf("bresil") + "/processo-pre-consular-estudantes-admitidos-inscritos", { note: { en: "Campus France Brazil lists exchange students as exempt from the interview.", fr: "Campus France Brésil indique que les étudiants en échange sont dispensés d'entretien." } }),
  CA: f("180 CAD", "180 CAD", cf("canada") + "/en/exchange-students", { note: { en: "Canadian citizens on a bilateral exchange don't pay the visa fee.", fr: "Les citoyens canadiens en échange bilatéral ne paient pas les frais de visa." } }),
  CM: f("85,000 FCFA, plus 16,000 FCFA for TLScontact", "85 000 FCFA, plus 16 000 FCFA pour TLScontact", "https://cameroun.campusfrance.org/fr/la-nouvelle-procedure-etudes-en-france"),
  CG: f("75,000 FCFA", "75 000 FCFA", cf("congobrazzaville") + "/les-8-etapes-de-la-procedure"),
  HK: f("1,800 HKD", "1 800 HKD", cf("hongkong") + "/student-visa-application-etudes-en-france-eef-platform-guide", { note: { en: "An academic interview is required, for exchange students too. Don't book TLScontact until Campus France emails you.", fr: "Un entretien est obligatoire, aussi pour les étudiants en échange. Ne réservez pas chez TLScontact avant l'e-mail de Campus France." } }),
  MO: f("1,800 HKD", "1 800 HKD", cf("hongkong") + "/student-visa-application-etudes-en-france-eef-platform-guide", { note: { en: "Macau residents use Campus France Hong Kong.", fr: "Les résidents de Macao passent par Campus France Hong Kong." } }),
  IN: f("20,000 INR", "20 000 INR", cf("inde") + "/increase-in-etudes-en-france-fees", { note: { en: "Pay only with the link sent by the official platform after your file is checked, never a link from an agency.", fr: "Payez uniquement avec le lien envoyé par la plateforme officielle après vérification du dossier, jamais avec celui d'une agence." } }),
  KE: f("7,999 KES, or 1,999 KES if you already have an admission letter", "7 999 KES, ou 1 999 KES si vous avez déjà une lettre d'admission", cf("kenya") + "/applying-to-french-universities-through-the-etudes-en-france-platform", { until: "2027-01-31" }),
  LB: f("320 EUR", "320 EUR", cf("liban") + "/system/files/medias/documents/2026-09/Guide%20Pr%C3%A9-consulaire%20FR-2027_0.pdf", { note: { en: "Exchange students also bring the agreement between the two universities and a certificate from their home university.", fr: "Les étudiants en échange apportent aussi l'accord entre les deux universités et une attestation de leur université d'origine." } }),
  MG: f("212,500 MGA under a cooperation agreement (half the standard fee)", "212 500 MGA dans le cadre d'un accord de coopération (moitié du tarif normal)", cf("madagascar") + "/la-procedure-a-suivre-pour-les-accords-de-cooperation-inter-universitaire", { note: { en: "Students under a cooperation agreement have no interview.", fr: "Les étudiants relevant d'un accord de coopération n'ont pas d'entretien." } }),
  MA: f("1,900 MAD", "1 900 MAD", cf("maroc") + "/les-frais-de-dossier-campus-france", { note: { en: "One payment covers October 2026 to September 2027.", fr: "Un paiement couvre d'octobre 2026 à septembre 2027." } }),
  MX: f("2,900 MXN", "2 900 MXN", cf("mexique") + "/system/files/medias/documents/2025-12/gu%C3%ADa%20aceptado_122025.pdf"),
  NG: f("120,000 NGN", "120 000 NGN", cf("nigeria") + "/i-have-an-admission", { note: { en: "Student visas are handled by TLScontact in Lagos; Campus France Nigeria says Abuja isn't processing them.", fr: "Les visas étudiants passent par TLScontact à Lagos ; Campus France Nigeria indique qu'Abuja ne les traite pas." } }),
  PK: f("30,000 PKR", "30 000 PKR", cf("pakistan") + "/apply-to-french-higher-education-institutions-through-etudes-en-france-candidature-campaign", { until: "2026-12-15" }),
  SN: f("85,000 FCFA", "85 000 FCFA", cf("senegal") + "/system/files/medias/documents/2026-10/Calendrier%20proc%C3%A9dure%20rentr%C3%A9e%202027%20(2).pdf", { until: "2026-12-15" }),
  TN: f("400 TND", "400 TND", cf("tunisie") + "/echange-entre-etablissements-tunisien-et-francais", { note: { en: "Exchanges between two public universities have no interview; other exchanges do.", fr: "Les échanges entre deux établissements publics n'ont pas d'entretien ; les autres en ont un." } }),
  GB: f("180 GBP", "180 GBP", "https://uk.campusfrance.org/application-and-visa-procedures"),
  US: f("270 USD for study abroad and exchange, 460 USD for a direct application", "270 USD pour un échange, 460 USD pour une candidature directe", cf("usa") + "/pay-the-etudes-en-france-application-fee"),
  IQ: { fee: { en: "not given on the page we read", fr: "non indiqués sur la page consultée" }, url: cf("irak") + "/en/guide-to-the-application-procedure-for-student-mobility-in-france", until: "2027-01-31" },
  ZA: { fee: { en: "not given on the page we read", fr: "non indiqués sur la page consultée" }, url: "https://southafrica.campusfrance.org/eef-guide-i-m-already-accepted-to-study-in-france", note: { en: "The interview is a video call. Start 8 to 12 weeks before your programme.", fr: "L'entretien se fait en visioconférence. Commencez 8 à 12 semaines avant le début du programme." } },
};

/** Notes for the visa step only. */
export const VISA_NOTES: Record<string, L> = {
  ML: { en: "In Mali, visa appointments for studies are requested by email from the consulate in Bamako. Steps: mali.campusfrance.org/la-demande-de-visa.", fr: "Au Mali, le rendez-vous visa études se demande par e-mail au consulat à Bamako. Étapes : mali.campusfrance.org/la-demande-de-visa." },
  NE: { en: "The French embassy in Niamey is closed. Check on France-Visas where residents of Niger apply before you pay for anything.", fr: "L'ambassade de France à Niamey est fermée. Vérifiez sur France-Visas où déposer la demande avant de payer quoi que ce soit." },
  LS: { en: "Campus France South Africa has a separate page for students from Lesotho: southafrica.campusfrance.org.", fr: "Campus France Afrique du Sud a une page à part pour les étudiants du Lesotho : southafrica.campusfrance.org." },
  MW: { en: "Campus France South Africa has a separate page for students from Malawi: southafrica.campusfrance.org.", fr: "Campus France Afrique du Sud a une page à part pour les étudiants du Malawi : southafrica.campusfrance.org." },
};

/** Every country, plus the territories people live in, except France and its overseas territories. */
export const COUNTRY_CODES = (
  "AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ " +
  "DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO GA GB GD GE GG GH GI GL GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP " +
  "KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MS MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ " +
  "OM PA PE PG PH PK PL PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ " +
  "UA UG US UY UZ VA VC VE VG VI VN VU WS XK YE ZA ZM ZW EH FK GU AS SH"
).split(" ");

/** Other names students type. Names themselves come from Intl.DisplayNames, in both languages. */
export const ALIASES: Record<string, string> = {
  CI: "ivory coast cote d'ivoire", MM: "burma birmanie", GB: "uk england scotland wales great britain angleterre", US: "usa america etats-unis",
  AE: "uae emirates dubai", CD: "drc rdc zaire congo kinshasa", CG: "congo brazzaville", SZ: "swaziland", TR: "turkey turquie", CZ: "czech republic",
  MK: "macedonia", CV: "cape verde cap-vert", TL: "east timor", KR: "south korea", KP: "north korea", PS: "palestine", HK: "hong kong", MO: "macau macao",
};

export type Route = "eef" | "direct" | "unclear";
/** Undefined when the country isn't known: the app then asks for it. */
export function routeFor(country: string | undefined): Route | undefined {
  if (!country || !COUNTRY_CODES.includes(country)) return undefined;
  if (UNCLEAR.includes(country)) return "unclear";
  return country in EEF ? "eef" : "direct";
}
export const siteFor = (country: string): string | undefined => EEF[country] ?? OTHER_SITES[country];
