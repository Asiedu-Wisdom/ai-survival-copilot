// Food, shops and admin help around Lille and Roubaix: everything the /resources page shows.
//
// TO ADD A PLACE: copy one entry, give it a unique `id`, and fill in the fields.
// - Only add places you could check. Put where you checked in `source` and the date in `checked`.
// - `lat` / `lng`: look the address up on https://api-adresse.data.gouv.fr/search/?q=<address>
//   (official French address API, free). No fixed address? Leave lat/lng out: the place shows in
//   the list but not on the map.
// - Re-check opening hours and access rules each term.

export type ResourceCategory = "food" | "african" | "budget" | "admin";
type Text = { en: string; fr: string };

export interface Resource {
  id: string;
  name: string;
  category: ResourceCategory;
  /** Street address, if the place has one. */
  address?: string;
  city: string;
  lat?: number;
  lng?: number;
  /** True when the pin marks a campus or street, not the exact door. */
  approximate?: boolean;
  url?: string;
  /** Text for the url button (defaults to the website's domain). */
  urlLabel?: string;
  description: Text;
  /** Who can use it / how to sign up. */
  howTo?: Text;
  /** Contact address, shown as an Email button. */
  email?: string;
  hours?: Text;
  /** Where we checked this. */
  source: string;
  checked: string;
  /**
   * Photo id in data/photos.ts, shown at the top of the card (16:9). Defaults to this place's id,
   * so a photo listed under the place's id shows without setting this.
   */
  photo?: string;
}

export const CATEGORIES: Record<ResourceCategory, { label: Text; color: string }> = {
  food: { label: { en: "Free food", fr: "Aide alimentaire" }, color: "#16a34a" },
  african: { label: { en: "African markets", fr: "Épiceries africaines" }, color: "#d97706" },
  budget: { label: { en: "Budget groceries", fr: "Courses pas chères" }, color: "#2563eb" },
  admin: { label: { en: "Admin help", fr: "Aide administrative" }, color: "#7c3aed" },
};
export const CATEGORY_IDS = Object.keys(CATEGORIES) as ResourceCategory[];

/**
 * Address for "Suggest a place" (mailto). To change it, edit the address below, or set
 * NEXT_PUBLIC_SUGGEST_EMAIL in .env.local / on your host (that wins over the default).
 */
export const SUGGEST_EMAIL = process.env.NEXT_PUBLIC_SUGGEST_EMAIL || "awisdom648@gmail.com";

// The English food aid page returned 404 on 29 December 2026. This French page works: the groceries
// are under "Remplir votre panier de courses et payer vos repas".
const ULILLE_FOOD = "https://www.univ-lille.fr/vie-des-campus/bourses-aides-financieres-et-materielles";
const ULILLE_FOOD_LABEL = "Université de Lille aid (in French)";
/** Who can apply, then how. Sources disagree on whether the AGORAé accept other schools. */
const ULILLE_ONLY: Text = { en: "Université de Lille students only.", fr: "Réservé aux étudiants de l'Université de Lille." };
const AGORAE_WHO: Text = {
  en: "For Université de Lille students. At another school? Ask them before applying.",
  fr: "Pour les étudiants de l'Université de Lille. Autre école ? Demandez-leur avant de postuler.",
};
const ulilleHowTo = (who: Text): Text => ({
  en: `${who.en} Apply on your ENT (Aides et accompagnement → Aides alimentaires) with your enrolment certificate and proof of budget. On the university page (in French), see "Remplir votre panier de courses et payer vos repas". General questions: aidesalimentaires@univ-lille.fr.`,
  fr: `${who.fr} Demande sur l'ENT (Aides et accompagnement → Aides alimentaires) avec certificat de scolarité et justificatifs de budget. Sur la page de l'université, voir « Remplir votre panier de courses et payer vos repas ». Questions générales : aidesalimentaires@univ-lille.fr.`,
});
const ULILLE_SOURCE = "Université de Lille aid page; épiceries solidaires access form (September 2024) for the contact emails";
const ULILLE_CHECKED = "2026-12-29";

export const RESOURCES: Resource[] = [
  // ---------- Free food ----------
  {
    id: "linkee",
    name: "Linkee (free food parcels)",
    category: "food",
    city: "Lille",
    url: "https://app-beneficiaire.linkee.co/",
    urlLabel: "Linkee app",
    description: {
      en: "Student association that hands out free food parcels, with no income condition.",
      fr: "Association étudiante qui distribue des colis alimentaires gratuits, sans condition de revenus.",
    },
    howTo: {
      en: "Sign up in the Linkee app, pick a distribution point and time slot, then come with your student card.",
      fr: "Inscrivez-vous sur l'appli Linkee, choisissez un point et un créneau de distribution, venez avec votre carte étudiante.",
    },
    hours: { en: "Distribution places and times are in the app; they change.", fr: "Les lieux et horaires sont dans l'appli ; ils changent." },
    source: "Linkee beneficiary app; info.gouv.fr; Lille Métropole anti-waste directory",
    checked: "2026-12-12",
  },
  {
    id: "crous-1-euro",
    name: "Crous restaurants: €1 meal",
    category: "food",
    city: "Everywhere in France",
    url: "https://www.etudiant.gouv.fr/fr/comment-beneficier-du-repas-crous-1-eu-3123",
    urlLabel: "etudiant.gouv.fr",
    description: {
      en: "A meal for €1 in every Crous university restaurant, for all students (not only scholarship holders) since 4 May 2026.",
      fr: "Un repas à 1 € dans tous les restaurants universitaires du Crous, pour tous les étudiants (pas seulement les boursiers) depuis le 4 mai 2026.",
    },
    howTo: { en: "Pay with an activated Izly account and your student card.", fr: "Payez avec un compte Izly activé et votre carte étudiante." },
    source: "etudiant.gouv.fr; lescrous.fr",
    checked: "2026-12-12",
  },
  {
    id: "agorae-roubaix",
    name: "AGORAé Roubaisienne (student grocery)",
    category: "food",
    address: "651 avenue des Nations Unies, 59100 Roubaix (IAE-LEA building, 3rd floor, room 306)",
    city: "Roubaix",
    lat: 50.697357,
    lng: 3.165298,
    url: ULILLE_FOOD,
    urlLabel: ULILLE_FOOD_LABEL,
    description: {
      en: "Student solidarity grocery: food and hygiene products at very low prices. Metro Gare Jean Lebas.",
      fr: "Épicerie solidaire étudiante : alimentation et hygiène à tout petit prix. Métro Gare Jean Lebas.",
    },
    howTo: ulilleHowTo(AGORAE_WHO),
    email: "agorae-roubaisienne@galille.org",
    source: ULILLE_SOURCE,
    checked: ULILLE_CHECKED,
  },
  {
    id: "campusserie",
    name: "La Campusserie (student grocery)",
    category: "food",
    address: "Campus Pont-de-Bois, building A hall, rue du Barreau, 59650 Villeneuve-d'Ascq",
    city: "Villeneuve-d'Ascq",
    lat: 50.626325,
    lng: 3.125934,
    approximate: true,
    url: ULILLE_FOOD,
    urlLabel: ULILLE_FOOD_LABEL,
    description: {
      en: "Student solidarity grocery, prices about 80% below normal. Metro Pont de Bois. The university's food aid office is on this campus too (Maison de l'étudiant, room R3-344).",
      fr: "Épicerie solidaire étudiante, prix environ 80 % moins chers. Métro Pont de Bois. Le service des aides alimentaires est aussi sur ce campus (Maison de l'étudiant, salle R3-344).",
    },
    howTo: ulilleHowTo(ULILLE_ONLY),
    email: "campusserie@alpha-lille.fr",
    source: ULILLE_SOURCE,
    checked: ULILLE_CHECKED,
  },
  {
    id: "agorae-cite-scientifique",
    name: "AGORAé Cité Scientifique (student grocery)",
    category: "food",
    address: "Campus Cité Scientifique, building P3, ground floor, room 24, 59650 Villeneuve-d'Ascq",
    city: "Villeneuve-d'Ascq",
    lat: 50.605379,
    lng: 3.13905,
    approximate: true,
    url: ULILLE_FOOD,
    urlLabel: ULILLE_FOOD_LABEL,
    description: {
      en: "Student solidarity grocery. Metro Cité Scientifique – Pr Gabillard.",
      fr: "Épicerie solidaire étudiante. Métro Cité Scientifique – Pr Gabillard.",
    },
    howTo: ulilleHowTo(AGORAE_WHO),
    email: "agorae-cs@galille.org",
    source: ULILLE_SOURCE,
    checked: ULILLE_CHECKED,
  },
  {
    id: "moulinerie",
    name: "La Moulinerie (student grocery)",
    category: "food",
    address: "Campus Moulins, building C, ground floor, 1 place Déliot, 59000 Lille",
    city: "Lille",
    lat: 50.619446,
    lng: 3.068555,
    approximate: true,
    url: ULILLE_FOOD,
    urlLabel: ULILLE_FOOD_LABEL,
    description: { en: "Student solidarity grocery. Metro Porte de Douai.", fr: "Épicerie solidaire étudiante. Métro Porte de Douai." },
    howTo: ulilleHowTo(ULILLE_ONLY),
    email: "moulinerie@alpha-lille.fr",
    source: ULILLE_SOURCE,
    checked: ULILLE_CHECKED,
  },
  {
    id: "episcea",
    name: "EPISCEA (student grocery)",
    category: "food",
    address: "Campus Santé / Pharmacie, building B, 3 rue du Professeur Laguesse, 59000 Lille",
    city: "Lille",
    lat: 50.605292,
    lng: 3.03951,
    approximate: true,
    url: ULILLE_FOOD,
    urlLabel: ULILLE_FOOD_LABEL,
    description: { en: "Student solidarity grocery. Metro CHU – Eurasanté.", fr: "Épicerie solidaire étudiante. Métro CHU – Eurasanté." },
    howTo: ulilleHowTo(ULILLE_ONLY),
    email: "episcea@alpha-lille.fr",
    source: ULILLE_SOURCE,
    checked: ULILLE_CHECKED,
  },
  {
    id: "fedepicerie",
    name: "La Fédépicerie (student grocery)",
    category: "food",
    // Université Catholique de Lille says no. 70, lilleaddict.fr (27 October 2026) says no. 42: no pin until checked.
    address: "boulevard Vauban, 59800 Lille (check the number on their Instagram)",
    city: "Lille",
    url: "https://www.instagram.com/fedepicerie_lille/",
    urlLabel: "Instagram",
    description: {
      en: "Student solidarity grocery for students in need in the Lille metropole, from any school, international students included. No scholarship needed.",
      fr: "Épicerie solidaire étudiante pour les étudiants en difficulté de la métropole lilloise, quelle que soit l'école, étudiants internationaux compris. Pas besoin d'être boursier.",
    },
    howTo: {
      en: "Any school. Sign up with the registration form linked on their Instagram profile.",
      fr: "Toutes les écoles. Inscription avec le formulaire indiqué sur leur profil Instagram.",
    },
    hours: { en: "Opening times are posted on their Instagram; they change.", fr: "Les horaires sont publiés sur leur Instagram ; ils changent." },
    source: "Université Catholique de Lille (univ-catholille.fr); lilleaddict.fr, 27 October 2026",
    checked: "2026-12-29",
  },

  // ---------- African markets ----------
  {
    id: "barkina-exotique",
    name: "Barkina Exotique",
    category: "african",
    address: "16 rue du Vieil Abreuvoir, 59100 Roubaix",
    city: "Roubaix",
    lat: 50.692118,
    lng: 3.173146,
    description: {
      en: "African grocery: food and non-food products. Also a parcel relay point and money transfer.",
      fr: "Épicerie africaine : alimentaire et non alimentaire. Aussi point relais colis et transfert d'argent.",
    },
    source: "Company register (Pappers), PagesJaunes, Mappy",
    checked: "2026-12-12",
  },
  {
    id: "delices-exotic",
    name: "Délices Exotic",
    category: "african",
    address: "171 rue Pierre Legrand, 59800 Lille (Fives)",
    city: "Lille",
    lat: 50.632446,
    lng: 3.09244,
    description: {
      en: "African food: registered as a fast-food restaurant that also sells groceries. The company also has a registered shop at no. 192 on the same street.",
      fr: "Cuisine africaine : enregistré comme restauration rapide, vend aussi de l'épicerie. La société a aussi un établissement au n° 192 de la même rue.",
    },
    hours: { en: "Mon–Sat 10:00–22:00 (PagesJaunes, check before going).", fr: "Lun–sam 10 h–22 h (PagesJaunes, à vérifier avant d'y aller)." },
    source: "Company register (annuaire-entreprises.data.gouv.fr, Pappers), PagesJaunes",
    checked: "2026-12-12",
  },

  // ---------- Budget groceries ----------
  {
    id: "wazemmes",
    name: "Wazemmes market",
    category: "budget",
    address: "Place de la Nouvelle Aventure, 59000 Lille",
    city: "Lille",
    lat: 50.626359,
    lng: 3.049297,
    approximate: true,
    description: {
      en: "Big open-air market: cheap fruit, vegetables, meat and fish, plus many African and Maghreb stalls. Best prices near closing time. Metro Gambetta.",
      fr: "Grand marché en plein air : fruits, légumes, viande et poisson pas chers, nombreux étals africains et maghrébins. Meilleurs prix en fin de marché. Métro Gambetta.",
    },
    hours: {
      en: "Outdoor market Tue & Thu mornings, Sun until about 15:00 (busiest). Covered hall Tue–Sun.",
      fr: "Marché extérieur mar. et jeu. matin, dim. jusque vers 15 h (le plus grand). Halle couverte du mardi au dimanche.",
    },
    source: "whereisthemarket.com",
    checked: "2026-12-12",
  },
  {
    id: "too-good-to-go",
    name: "Too Good To Go (app)",
    category: "budget",
    city: "Everywhere",
    url: "https://www.toogoodtogo.com/fr",
    urlLabel: "toogoodtogo.com",
    description: {
      en: "Shops and bakeries sell their unsold food of the day in surprise bags at a big discount.",
      fr: "Commerces et boulangeries vendent leurs invendus du jour en paniers surprise à prix très réduit.",
    },
    source: "Too Good To Go",
    checked: "2026-12-12",
  },

  // ---------- Admin help ----------
  {
    id: "maison-internationale",
    name: "Maison Internationale, Université de Lille",
    category: "admin",
    address: "Campus Cité Scientifique, building A4, 59655 Villeneuve-d'Ascq",
    city: "Villeneuve-d'Ascq",
    // No pin: the exact building isn't geocoded, and a campus pin would hide the AGORAé one.
    url: "mailto:maison-internationale@univ-lille.fr",
    urlLabel: "maison-internationale@univ-lille.fr",
    description: {
      en: "Help with titre de séjour files (appointments, computers and scanner), housing problems and scams. Phone 03 20 43 44 07.",
      fr: "Aide pour les dossiers de titre de séjour (rendez-vous, ordinateurs et scanner), problèmes de logement et arnaques. Tél. 03 20 43 44 07.",
    },
    howTo: {
      en: "Université de Lille students. Other schools have their own international office: ask yours.",
      fr: "Étudiants de l'Université de Lille. Les autres écoles ont leur propre service international : demandez au vôtre.",
    },
    hours: { en: "Mon–Fri 8:45–16:30.", fr: "Lun–ven 8 h 45–16 h 30." },
    source: "knowledge/90-lille-roubaix-local.md (Université de Lille international guides)",
    checked: "2026-12-08",
  },
  {
    id: "prefecture-nord",
    name: "Préfecture du Nord",
    category: "admin",
    address: "12-14 rue Jean sans Peur, 59800 Lille",
    city: "Lille",
    lat: 50.633894,
    lng: 3.06051,
    url: "https://www.nord.gouv.fr",
    urlLabel: "nord.gouv.fr",
    description: {
      en: "Residence permits for Lille and Roubaix residents. Student permits are filed online on ANEF; the préfecture only calls you in for fingerprints or to collect your card. Metro République Beaux-Arts or Rihour.",
      fr: "Titres de séjour pour Lille et Roubaix. Les titres étudiants se demandent en ligne sur l'ANEF ; la préfecture vous convoque seulement pour les empreintes ou la remise du titre. Métro République Beaux-Arts ou Rihour.",
    },
    howTo: { en: "By appointment / convocation only. Don't go without one.", fr: "Sur rendez-vous ou convocation uniquement. N'y allez pas sans." },
    source: "knowledge/90-lille-roubaix-local.md",
    checked: "2026-12-08",
  },
  {
    id: "caf-nord",
    name: "CAF du Nord",
    category: "admin",
    city: "Lille / Roubaix",
    url: "https://www.caf.fr",
    urlLabel: "caf.fr",
    description: {
      en: "Housing aid (APL / ALS). Everything is done online on caf.fr; agencies in Lille and Roubaix see you by appointment, booked from your caf.fr account.",
      fr: "Aides au logement (APL / ALS). Tout se fait en ligne sur caf.fr ; les agences de Lille et Roubaix reçoivent sur rendez-vous, à prendre depuis votre compte caf.fr.",
    },
    source: "knowledge/90-lille-roubaix-local.md, knowledge/50-caf.md",
    checked: "2026-12-08",
  },
];

export const hasPin = (r: Resource): r is Resource & { lat: number; lng: number } => typeof r.lat === "number" && typeof r.lng === "number";

/**
 * Directions in the phone's maps app: Apple Maps on iPhone/iPad/Mac, Google Maps elsewhere
 * (opens the Google Maps app on Android when installed).
 */
export function directionsUrl(r: Resource, apple = false): string | null {
  if (!hasPin(r) && !r.address) return null;
  const dest = r.address ? r.address.replace(/\s*\(.*?\)/g, "") : `${r.lat},${r.lng}`;
  return apple
    ? `https://maps.apple.com/?daddr=${encodeURIComponent(dest)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
}
