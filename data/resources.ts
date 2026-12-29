// Food, shops and admin help, per city: everything the /resources page shows.
//
// TO ADD A PLACE: copy one entry, give it a unique `id`, and fill in the fields.
// - `areas`: the cities whose page shows it (ids from lib/cities.ts), or "all" for something that
//   works everywhere in France ("Other city" included). `city` is only the text shown on the card.
// - Only add places you could check. Put where you checked in `source` and the date in `checked`.
// - `lat` / `lng`: look the address up on https://api-adresse.data.gouv.fr/search/?q=<address>
//   (official French address API, free). Use the result only if its street and town match. No good
//   match, or no fixed address? Leave lat/lng out: the place shows in the list but not on the map.
// - A supermarket chain with many stores: don't list each store. Set `chain` to the name to search
//   for, `areas: "all"`, and the card shows one map search per town in CHAIN_TOWNS.
// - Re-check opening hours and access rules each term.

import type { CityId } from "../lib/cities.ts";

export type ResourceCategory = "food" | "african" | "world" | "budget" | "admin";
type Text = { en: string; fr: string };

export interface Resource {
  id: string;
  name: string;
  category: ResourceCategory;
  /** Which cities' pages show this place: "all" means every city, "Other city" included. */
  areas: CityId[] | "all";
  /** Street address, if the place has one. */
  address?: string;
  /** Text shown on the card. */
  city: string;
  lat?: number;
  lng?: number;
  /** True when the pin marks a campus or street, not the exact door. */
  approximate?: boolean;
  /** A chain with many stores: the name to search for on a map, per town. */
  chain?: string;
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
  world: { label: { en: "Asian & halal shops", fr: "Épiceries asiatiques et halal" }, color: "#db2777" },
  budget: { label: { en: "Budget groceries", fr: "Courses pas chères" }, color: "#2563eb" },
  admin: { label: { en: "Admin help", fr: "Aide administrative" }, color: "#7c3aed" },
};
export const CATEGORY_IDS = Object.keys(CATEGORIES) as ResourceCategory[];

/** Where the map starts for each city, and where it stays when the city has no pins. */
export const MAP_CENTERS: Record<CityId, { lat: number; lng: number; zoom: number }> = {
  lille: { lat: 50.645, lng: 3.1, zoom: 11 },
  paris: { lat: 48.857, lng: 2.352, zoom: 11 },
  lyon: { lat: 45.76, lng: 4.85, zoom: 11 },
  marseille: { lat: 43.3, lng: 5.4, zoom: 11 },
  toulouse: { lat: 43.604, lng: 1.444, zoom: 11 },
  other: { lat: 46.6, lng: 2.4, zoom: 5 },
};

/** Towns to search for a chain's stores, per city. "Other city" gets one "near me" search. */
export const CHAIN_TOWNS: Record<CityId, string[]> = {
  lille: ["Lille", "Roubaix", "Tourcoing"],
  paris: ["Paris"],
  lyon: ["Lyon", "Villeurbanne"],
  marseille: ["Marseille", "Aix-en-Provence"],
  toulouse: ["Toulouse"],
  other: [],
};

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

const CHECKED = "2026-12-29";

// Paris Store: one entry per store, all from the chain's own list (shop directories still give an
// old Toulouse address).
const PARIS_STORE_URL = "https://paris-store.com/magasins/";
const parisStore = (p: Pick<Resource, "id" | "areas" | "address" | "city" | "lat" | "lng" | "hours">): Resource => ({
  ...p,
  name: "Paris Store (Asian supermarket)",
  category: "world",
  url: PARIS_STORE_URL,
  urlLabel: "paris-store.com",
  description: {
    en: "Asian supermarket chain: food and groceries from Asia.",
    fr: "Chaîne de supermarchés asiatiques : alimentation et épicerie d'Asie.",
  },
  source: "Paris Store store list (paris-store.com/magasins)",
  checked: CHECKED,
});

const triangle = (p: Pick<Resource, "id" | "areas" | "address" | "city" | "lat" | "lng" | "hours" | "source"> & { name?: string; extra?: Text }): Resource => ({
  id: p.id,
  areas: p.areas,
  address: p.address,
  city: p.city,
  lat: p.lat,
  lng: p.lng,
  hours: p.hours,
  source: p.source,
  name: p.name ?? "Triangle (halal supermarket)",
  category: "world",
  description: {
    en: `Halal supermarket.${p.extra ? ` ${p.extra.en}` : ""}`,
    fr: `Supermarché halal.${p.extra ? ` ${p.extra.fr}` : ""}`,
  },
  checked: CHECKED,
});

// Cop1: places change, so no address or pin. Each city's page lists the current ones.
const COP1_HOW: Text = {
  en: "Book a slot on the city's page, then bring the confirmation QR code, your student card or enrolment certificate, and your own bag. If it's full, new slots are announced on Instagram.",
  fr: "Réservez un créneau sur la page de la ville, puis venez avec le QR code de confirmation, votre carte étudiante ou certificat de scolarité, et votre propre sac. Si c'est complet, les nouveaux créneaux sont annoncés sur Instagram.",
};
const cop1 = (id: string, area: CityId, city: string, url: string, when: Text): Resource => ({
  id,
  name: "Cop1 (free food baskets)",
  category: "food",
  areas: [area],
  city,
  url,
  urlLabel: "cop1.fr",
  description: {
    en: "Student association that gives free food baskets to students.",
    fr: "Association étudiante qui distribue des paniers alimentaires gratuits aux étudiants.",
  },
  howTo: COP1_HOW,
  hours: when,
  source: "cop1.fr",
  checked: CHECKED,
});

export const RESOURCES: Resource[] = [
  // ---------- Free food ----------
  {
    id: "linkee",
    name: "Linkee (free food parcels)",
    category: "food",
    areas: ["lille", "paris", "lyon", "toulouse"],
    city: "Lille, Paris, Lyon, Toulouse",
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
    areas: "all",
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
    areas: ["lille"],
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
    areas: ["lille"],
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
    areas: ["lille"],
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
    areas: ["lille"],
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
    areas: ["lille"],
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
    areas: ["lille"],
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
  {
    id: "amitie-partage",
    name: "Amitié Partage (student food distribution)",
    category: "food",
    areas: ["lille"],
    address: "93 boulevard Gambetta, 59100 Roubaix",
    city: "Roubaix",
    lat: 50.692373,
    lng: 3.183071,
    url: "https://www.helloasso.com/associations/amitie-partage-roubaix",
    urlLabel: "HelloAsso",
    description: {
      en: "Food distribution for students, €1 per person. Near Eurotéléport.",
      fr: "Distribution alimentaire pour les étudiants, 1 € par personne. Près d'Eurotéléport.",
    },
    howTo: {
      en: "Students aged 17 to 28. Book a slot on HelloAsso (€1 per person). Bring ID, your student card or enrolment certificate, and a shopping bag. Places are limited and sell out.",
      fr: "Étudiants de 17 à 28 ans. Réservez un créneau sur HelloAsso (1 € par personne). Venez avec une pièce d'identité, votre carte étudiante ou certificat de scolarité, et un sac de courses. Les places sont limitées et partent vite.",
    },
    hours: {
      en: "About once a week, often Thursday 17:00–19:00. Dates are on HelloAsso.",
      fr: "Environ une fois par semaine, souvent le jeudi de 17 h à 19 h. Les dates sont sur HelloAsso.",
    },
    source: "Amitié Partage's HelloAsso page",
    checked: CHECKED,
  },
  cop1("cop1-lille", "lille", "Lille", "https://cop1.fr/ville/lille/", {
    en: "At the Maison des Associations, 27 rue Jean Bart, Lille. Starts again in January 2027.",
    fr: "À la Maison des Associations, 27 rue Jean Bart, Lille. Reprise en janvier 2027.",
  }),
  cop1("cop1-paris", "paris", "Paris", "https://cop1.fr/ville/paris/", {
    en: "Tuesday, Wednesday and Thursday evenings, in the 5th, 17th and 3rd arrondissements.",
    fr: "Mardi, mercredi et jeudi soir, dans les 5e, 17e et 3e arrondissements.",
  }),
  cop1("cop1-lyon", "lyon", "Lyon / Villeurbanne", "https://cop1.fr/ville/lyon/", {
    en: "Wednesday in Villeurbanne, Friday in Lyon 7e.",
    fr: "Mercredi à Villeurbanne, vendredi à Lyon 7e.",
  }),
  cop1("cop1-marseille", "marseille", "Marseille", "https://cop1.fr/ville/marseille/", {
    en: "Saturday 11:00–12:30, 3 rue Pierre Roche, 13004 Marseille.",
    fr: "Samedi de 11 h à 12 h 30, 3 rue Pierre Roche, 13004 Marseille.",
  }),
  cop1("cop1-toulouse", "toulouse", "Toulouse", "https://cop1.fr/ville/toulouse/", {
    en: "Every other Saturday, 11:00–13:10.",
    fr: "Un samedi sur deux, de 11 h à 13 h 10.",
  }),
  cop1("cop1-other", "other", "About 30 cities", "https://cop1.fr/beneficier/", {
    en: "In about 30 cities, including Bordeaux, Nantes, Strasbourg, Montpellier and Rouen. Find yours on the page.",
    fr: "Dans une trentaine de villes, dont Bordeaux, Nantes, Strasbourg, Montpellier et Rouen. Trouvez la vôtre sur la page.",
  }),
  {
    id: "agorae-lyon-1",
    name: "AGORAé Lyon 1 (student grocery)",
    category: "food",
    areas: ["lyon"],
    address: "12-14 rue Raphaël Dubois, 69100 Villeurbanne (Bâtiment Déambulatoire)",
    city: "Villeurbanne",
    // The address API only finds the street, not no. 12-14.
    lat: 45.780858,
    lng: 4.86808,
    approximate: true,
    url: "https://gaelis.fr/agorae-2/",
    urlLabel: "gaelis.fr",
    description: {
      en: "Student grocery at very low prices, for students in financial difficulty.",
      fr: "Épicerie étudiante à tout petit prix, pour les étudiants en difficulté financière.",
    },
    howTo: { en: "Apply with the form on gaelis.fr; a committee decides.", fr: "Demande avec le formulaire sur gaelis.fr ; une commission décide." },
    source: "GAELIS (gaelis.fr)",
    checked: CHECKED,
  },
  {
    id: "agorae-lyon-2",
    name: "AGORAé Lyon 2 (student grocery)",
    category: "food",
    areas: ["lyon"],
    address: "5 avenue Pierre Mendès France, 69500 Bron (Bâtiment MDE)",
    city: "Bron",
    lat: 45.722593,
    lng: 4.915127,
    url: "https://gaelis.fr/agorae-2/",
    urlLabel: "gaelis.fr",
    description: {
      en: "Student grocery at very low prices, for students in financial difficulty.",
      fr: "Épicerie étudiante à tout petit prix, pour les étudiants en difficulté financière.",
    },
    howTo: { en: "Apply with the form on gaelis.fr; a committee decides.", fr: "Demande avec le formulaire sur gaelis.fr ; une commission décide." },
    source: "GAELIS (gaelis.fr)",
    checked: CHECKED,
  },
  {
    id: "amu-epiceries",
    name: "Aix-Marseille Université student groceries",
    category: "food",
    areas: ["marseille"],
    city: "Marseille / Aix-en-Provence",
    url: "https://carriere.univ-amu.fr/en/commitments/community-grocery-stores",
    urlLabel: "univ-amu.fr",
    description: {
      en: "Student groceries on several campuses, for Aix-Marseille Université students in financial difficulty. Ask your student office which one is yours.",
      fr: "Épiceries étudiantes sur plusieurs campus, pour les étudiants d'Aix-Marseille Université en difficulté financière. Demandez à votre service de la vie étudiante laquelle est la vôtre.",
    },
    howTo: { en: "Aix-Marseille Université students only.", fr: "Réservé aux étudiants d'Aix-Marseille Université." },
    source: "Aix-Marseille Université (univ-amu.fr)",
    checked: CHECKED,
  },
  {
    id: "petit-sable",
    name: "Le Petit Sable (student grocery)",
    category: "food",
    areas: ["toulouse"],
    // The address API doesn't know allée Huguette Delavault: no pin.
    address: "132 allée Huguette Delavault, Toulouse (campus Rangueil, Bâtiment 1TP1)",
    city: "Toulouse",
    url: "https://www.utoulouse.fr/au-quotidien/epicerie-sociale-et-solidaire-le-petit-sable",
    urlLabel: "utoulouse.fr",
    description: {
      en: "Food at about 20% of the normal price, for Université de Toulouse (Paul Sabatier) students in financial difficulty.",
      fr: "Alimentation à environ 20 % du prix normal, pour les étudiants de l'Université de Toulouse (Paul Sabatier) en difficulté financière.",
    },
    howTo: { en: "Apply online from the university page.", fr: "Demande en ligne depuis la page de l'université." },
    hours: {
      en: "Mon, Wed and Fri 11:00–14:00; Tue and Thu 11:00–18:30.",
      fr: "Lun, mer et ven 11 h–14 h ; mar et jeu 11 h–18 h 30.",
    },
    source: "Université de Toulouse (utoulouse.fr)",
    checked: CHECKED,
  },
  {
    id: "ut-capitole-epicerie",
    name: "Toulouse Capitole student grocery",
    category: "food",
    areas: ["toulouse"],
    city: "Toulouse (Anciennes Facultés campus)",
    url: "https://www.ut-capitole.fr/home/incoming-students/students-life/practical-information/health-and-social-services/opening-of-a-solidarity-grocery-store-at-ut-capitole",
    urlLabel: "ut-capitole.fr",
    description: {
      en: "Solidarity grocery on the Anciennes Facultés campus, for students in serious financial difficulty. Also open to students of other schools.",
      fr: "Épicerie solidaire sur le campus des Anciennes Facultés, pour les étudiants en grande difficulté financière. Ouverte aussi aux étudiants d'autres établissements.",
    },
    howTo: { en: "Apply online (see the link).", fr: "Demande en ligne (voir le lien)." },
    source: "Université Toulouse Capitole (ut-capitole.fr)",
    checked: CHECKED,
  },

  // ---------- African markets ----------
  {
    id: "barkina-exotique",
    name: "Barkina Exotique",
    category: "african",
    areas: ["lille"],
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
    areas: ["lille"],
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
  {
    id: "rue-dejean",
    name: "Rue Dejean market",
    category: "african",
    areas: ["paris"],
    address: "rue Dejean, 75018 Paris",
    city: "Paris 18e",
    lat: 48.887322,
    lng: 2.350517,
    approximate: true,
    description: {
      en: "A street of African food shops and stalls. Metro Château Rouge.",
      fr: "Une rue d'épiceries et d'étals africains. Métro Château Rouge.",
    },
    hours: {
      en: "Tuesday to Saturday, and Sunday morning. Closed Monday (check before going).",
      fr: "Du mardi au samedi, et le dimanche matin. Fermé le lundi (à vérifier avant d'y aller).",
    },
    source: "evous.fr",
    checked: CHECKED,
  },

  // ---------- Asian & halal shops ----------
  parisStore({
    id: "paris-store-roubaix",
    areas: ["lille"],
    address: "23 rue du Collège, 59100 Roubaix",
    city: "Roubaix",
    lat: 50.693513,
    lng: 3.179736,
    hours: { en: "Mon–Thu 9:00–19:00, Fri–Sat 8:00–19:00, closed Sun.", fr: "Lun–jeu 9 h–19 h, ven–sam 8 h–19 h, fermé le dim." },
  }),
  parisStore({
    id: "paris-store-ivry",
    areas: ["paris"],
    address: "44 avenue d'Ivry, 75013 Paris",
    city: "Paris 13e",
    lat: 48.823457,
    lng: 2.365802,
    hours: {
      en: "Mon 9:30–18:40, Tue–Thu 8:45–19:00, Fri 8:45–19:30, Sat 8:00–19:30, Sun 8:00–12:30.",
      fr: "Lun 9 h 30–18 h 40, mar–jeu 8 h 45–19 h, ven 8 h 45–19 h 30, sam 8 h–19 h 30, dim 8 h–12 h 30.",
    },
  }),
  parisStore({
    id: "paris-store-evangile",
    areas: ["paris"],
    address: "8-10 rue de l'Évangile, 75018 Paris",
    city: "Paris 18e",
    lat: 48.89179,
    lng: 2.361637,
    hours: {
      en: "Tue–Fri 9:00–19:30, Sat 8:30–19:30, Sun 8:30–12:30, closed Mon.",
      fr: "Mar–ven 9 h–19 h 30, sam 8 h 30–19 h 30, dim 8 h 30–12 h 30, fermé le lun.",
    },
  }),
  parisStore({
    id: "paris-store-villette",
    areas: ["paris"],
    address: "5 boulevard de la Villette, 75010 Paris",
    city: "Paris 10e",
    lat: 48.872375,
    lng: 2.37629,
    hours: { en: "Mon–Sat 9:00–19:40, Sun 8:45–12:45.", fr: "Lun–sam 9 h–19 h 40, dim 8 h 45–12 h 45." },
  }),
  parisStore({
    id: "paris-store-venissieux",
    areas: ["lyon"],
    address: "8 boulevard Irène Joliot-Curie, 69200 Vénissieux",
    city: "Vénissieux",
    lat: 45.72315,
    lng: 4.872161,
    hours: { en: "Mon–Sat 8:30–19:20, closed Sun.", fr: "Lun–sam 8 h 30–19 h 20, fermé le dim." },
  }),
  parisStore({
    id: "paris-store-marseille",
    areas: ["marseille"],
    // The address API matched only "boulevard de Plombières aérien" (the raised road), not no. 61: no pin.
    address: "61 boulevard de Plombières, 13003 Marseille",
    city: "Marseille 3e",
    hours: { en: "Mon–Sat 9:30–19:15, closed Sun.", fr: "Lun–sam 9 h 30–19 h 15, fermé le dim." },
  }),
  parisStore({
    id: "paris-store-toulouse",
    areas: ["toulouse"],
    address: "1 impasse André Marestan, 31100 Toulouse",
    city: "Toulouse",
    lat: 43.56525,
    lng: 1.406318,
    hours: { en: "Mon–Fri 9:00–18:45, Sat 9:00–19:15, closed Sun.", fr: "Lun–ven 9 h–18 h 45, sam 9 h–19 h 15, fermé le dim." },
  }),
  {
    ...parisStore({ id: "paris-store-other", areas: ["other"], city: "Other cities" }),
    description: {
      en: "Asian supermarket chain. Stores in other cities too, such as Strasbourg, Tours and near Montpellier. See the list.",
      fr: "Chaîne de supermarchés asiatiques. Des magasins dans d'autres villes aussi, comme Strasbourg, Tours et près de Montpellier. Voir la liste.",
    },
  },
  triangle({
    id: "triangle-roubaix",
    areas: ["lille"],
    address: "150 rue de l'Épeule, 59100 Roubaix",
    city: "Roubaix",
    lat: 50.688751,
    lng: 3.158291,
    hours: { en: "Every day 9:00–19:30 (PagesJaunes, check before going).", fr: "Tous les jours 9 h–19 h 30 (PagesJaunes, à vérifier avant d'y aller)." },
    source: "PagesJaunes",
  }),
  triangle({
    id: "triangle-lomme",
    name: "Triangle Lomme (halal supermarket)",
    areas: ["lille"],
    address: "183 rue Anatole France, 59160 Lille (Lomme)",
    city: "Lomme (Lille)",
    lat: 50.635504,
    lng: 3.015253,
    source: "Triangle's Facebook page",
  }),
  triangle({
    id: "triangle-tourcoing",
    areas: ["lille"],
    address: "279 avenue de la Fin de la Guerre, 59200 Tourcoing",
    city: "Tourcoing",
    lat: 50.730114,
    lng: 3.140235,
    source: "Triangle's Facebook page",
  }),
  triangle({
    id: "triangle-venissieux",
    areas: ["lyon"],
    address: "2 rue Lounès Matoub, 69200 Vénissieux (Minguettes)",
    city: "Vénissieux",
    lat: 45.6965,
    lng: 4.872006,
    extra: { en: "Opened in December 2024.", fr: "Ouvert en décembre 2024." },
    source: "Triangle's Facebook page; Expressions Vénissieux",
  }),

  // ---------- Budget groceries ----------
  {
    id: "wazemmes",
    name: "Wazemmes market",
    category: "budget",
    areas: ["lille"],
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
    id: "marche-barbes",
    name: "Marché Barbès",
    category: "budget",
    areas: ["paris"],
    address: "boulevard de la Chapelle, 75018 Paris (under the raised metro)",
    city: "Paris 18e",
    lat: 48.884363,
    lng: 2.356763,
    approximate: true,
    url: "https://www.paris.fr/lieux/marches-alimentaires/tous-les-horaires",
    urlLabel: "paris.fr",
    description: {
      en: "Open-air food market under the raised metro line.",
      fr: "Marché alimentaire en plein air sous le métro aérien.",
    },
    hours: {
      en: "Wednesday and Saturday, from 7:00 until early afternoon.",
      fr: "Mercredi et samedi, de 7 h jusqu'en début d'après-midi.",
    },
    source: "paris.fr (food market hours)",
    checked: CHECKED,
  },
  {
    id: "marche-capucins",
    name: "Marché des Capucins (Noailles)",
    category: "budget",
    areas: ["marseille"],
    address: "5 rue du Marché des Capucins, 13001 Marseille",
    city: "Marseille 1er",
    lat: 43.296576,
    lng: 5.379854,
    url: "https://www.myprovence.fr/agenda/marche/marseille/marche-des-capucins-noailles",
    urlLabel: "myprovence.fr",
    description: {
      en: "Market with fruit, vegetables, herbs and fish. The streets around it sell many exotic products.",
      fr: "Marché de fruits, légumes, herbes et poisson. Les rues autour vendent beaucoup de produits exotiques.",
    },
    hours: { en: "Monday to Saturday, 8:00–19:00.", fr: "Du lundi au samedi, 8 h–19 h." },
    source: "myprovence.fr",
    checked: CHECKED,
  },
  {
    id: "aldi",
    name: "Aldi (discount supermarket)",
    category: "budget",
    areas: "all",
    chain: "Aldi",
    city: "Everywhere in France",
    url: "https://www.aldi.fr/tous-les-etablissements.html",
    urlLabel: "All Aldi stores",
    description: {
      en: "Discount supermarket chain: low prices on everyday groceries.",
      fr: "Chaîne de supermarchés discount : petits prix sur les courses de tous les jours.",
    },
    source: "aldi.fr store list",
    checked: CHECKED,
  },
  {
    id: "leclerc",
    name: "E.Leclerc (large supermarket)",
    category: "budget",
    areas: "all",
    chain: "Leclerc",
    city: "Everywhere in France",
    url: "https://www.e.leclerc/trouver-un-magasin",
    urlLabel: "Find a Leclerc by postcode",
    description: {
      en: "Large supermarket chain.",
      fr: "Chaîne de grands supermarchés.",
    },
    source: "e.leclerc store finder",
    checked: CHECKED,
  },
  {
    id: "too-good-to-go",
    name: "Too Good To Go (app)",
    category: "budget",
    areas: "all",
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
    areas: ["lille"],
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
    areas: ["lille"],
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
    areas: ["lille"],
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

/** True when the place belongs to this city itself, not to "all". */
export const isLocalTo = (r: Resource, city: CityId) => r.areas !== "all" && r.areas.includes(city);

/**
 * The places a city's page shows: grouped by category (in CATEGORY_IDS order), with the city's own
 * places first in each category and the "all" ones after.
 */
export function resourcesFor(city: CityId): Resource[] {
  const rank = (r: Resource) => CATEGORY_IDS.indexOf(r.category) * 2 + (isLocalTo(r, city) ? 0 : 1);
  return RESOURCES.filter((r) => r.areas === "all" || isLocalTo(r, city)).sort((a, b) => rank(a) - rank(b));
}

export const hasPin = (r: Resource): r is Resource & { lat: number; lng: number } => typeof r.lat === "number" && typeof r.lng === "number";

/** A map search: Apple Maps on iPhone/iPad/Mac, Google Maps elsewhere. */
const searchUrl = (query: string, apple: boolean) =>
  apple ? `https://maps.apple.com/?q=${encodeURIComponent(query)}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/**
 * One map search per town for a chain ("Aldi Roubaix"). For "Other city" a single search for the
 * chain name alone, with `town: null` ("Aldi near me"). Empty for a place that isn't a chain.
 */
export function chainSearches(r: Resource, city: CityId, apple = false): { town: string | null; url: string }[] {
  if (!r.chain) return [];
  const towns = CHAIN_TOWNS[city];
  if (!towns.length) return [{ town: null, url: searchUrl(r.chain, apple) }];
  return towns.map((town) => ({ town, url: searchUrl(`${r.chain} ${town}`, apple) }));
}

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

/**
 * Plain-text list of a city's own places (not the "all" ones), for the Ask assistant's per-city
 * block. Empty for Lille, whose places are in knowledge/95-food-and-shops-lille-roubaix.md.
 */
export function placesPromptBlock(city: CityId): string {
  if (city === "lille") return "";
  const local = RESOURCES.filter((r) => isLocalTo(r, city));
  if (!local.length) return "";
  return [
    "Places listed on the app's Resources page (/resources) for this city. You may point students to them:",
    ...local.map((r) => `- ${r.name}${r.address ? `, ${r.address}` : ""}${r.url?.startsWith("https://") ? `: ${r.url}` : ""}`),
  ].join("\n");
}
