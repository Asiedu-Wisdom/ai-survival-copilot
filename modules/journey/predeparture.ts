// Before-departure steps for students in Ghana: Études en France, admission, visa, first housing.
// Every fact comes from docs/research/M5_GHANA_PRE_DEPARTURE.md (official sources, checked on
// CHECKED). Points the sources don't settle are in `confirm` and shown as "To be confirmed".
// Deterministic, like timeline.ts: no AI call.
import type { About } from "./about.ts";
import type { Doc, Profile, Task } from "./timeline.ts";

export const CHECKED = "2026-12-21";

const SRC = {
  calendar: "https://www.ghana.campusfrance.org/admissions-for-the-20272028-academic-year-in-france-open-in-october-2026",
  afterAdmission: "https://www.ghana.campusfrance.org/what-to-do-after-gaining-admission-into-a-program-via-the-etudes-en-france-portal",
  visaPage: "https://www.ghana.campusfrance.org/visa-application-for-admissions-outside-etudes-en-france",
  checklist: "https://www.ghana.campusfrance.org/system/files/medias/documents/2024-06/OFFICIAL%20STUDENT%20VISA%20CHECKLIST.%202024%20-EN.pdf",
  franceVisas: "https://france-visas.gouv.fr/en/web/france-visas/ghana",
  housing: "https://www.etudiant.gouv.fr/en/accommodation-193",
};

const doc = (id: string, en: string, fr: string): Doc => ({ id, label: { en, fr } });
export const PRE_DOCS = {
  passport: doc("gh-passport", "Passport: 2 blank pages, valid 3 months after the visa ends (original + copy)", "Passeport : 2 pages vierges, valable 3 mois après la fin du visa (original + copie)"),
  photos: doc("gh-photos", "2 ID photos (ICAO standard)", "2 photos d'identité (norme OACI)"),
  birth: doc("gh-birth", "Birth certificate (copy)", "Acte de naissance (copie)"),
  degree: doc("gh-degree", "Last degree obtained (original + copy)", "Dernier diplôme obtenu (original + copie)"),
  transcript: doc("gh-transcript", "Transcript (original + copy)", "Relevé de notes (original + copie)"),
  eefSlip: doc("gh-eef-slip", "Études en France attestation slip", "Attestation Études en France"),
  blocked: doc("gh-blocked", "Blocked account statement and bank letter (or scholarship certificate)", "Relevé du compte bloqué et lettre de la banque (ou attestation de bourse)"),
  stay: doc("gh-stay", "Proof of accommodation for your first 3 months", "Justificatif d'hébergement pour les 3 premiers mois"),
  form: doc("gh-form", "France-Visas form and receipt, filled in and signed", "Formulaire France-Visas et reçu, remplis et signés"),
  cvec: doc("gh-cvec", "CVEC certificate, if your admission letter asks for it", "Attestation CVEC, si votre lettre d'admission la demande"),
};

const DAY = 24 * 60 * 60 * 1000;
const parse = (d: string) => new Date(d + "T00:00:00Z");
const fmt = (d: Date) => d.toISOString().slice(0, 10);
const before = (d: string, days: number) => fmt(new Date(parse(d).getTime() - days * DAY));

/** The 2027/2028 Études en France calendar applies to arrivals for that academic year. */
const intake2027 = (arrival: string) => arrival >= "2027-06-01" && arrival <= "2028-02-28";

/** True when this student gets the Ghana before-departure steps. */
export function hasPreDeparture(p: Profile, a: About): boolean {
  const coming = a.pathway === "exchange" || a.pathway === "independent" || a.pathway === "unsure";
  return coming && (a.residenceCountry === "GH" || (!a.residenceCountry && p.nationality === "ghanaian"));
}

export function buildPreDeparture(p: Profile, a: About): Task[] {
  if (!hasPreDeparture(p, a)) return [];
  const arrival = p.arrivalDate;
  const exchange = a.pathway === "exchange";
  const fixed = intake2027(arrival);
  const otherIntake = fixed ? undefined : {
    en: "These dates are estimates from your arrival date. Check the Études en France calendar for your intake on Campus France Ghana.",
    fr: "Ces dates sont estimées à partir de votre date d'arrivée. Vérifiez le calendrier Études en France de votre rentrée sur Campus France Ghana.",
  };
  const tasks: Task[] = [];
  const add = (t: Omit<Task, "dependencies" | "documents" | "checked"> & Partial<Pick<Task, "dependencies" | "documents">>) =>
    // strictDue: a missed date before departure can cost the trip, so it never turns into "When you can".
    tasks.push({ dependencies: [], documents: [], checked: CHECKED, strictDue: true, ...t });
  const join = (...parts: ({ en: string; fr: string } | undefined)[]) => {
    const list = parts.filter(Boolean) as { en: string; fr: string }[];
    return list.length ? { en: list.map((x) => x.en).join(" "), fr: list.map((x) => x.fr).join(" ") } : undefined;
  };

  // --- Apply: Études en France -----------------------------------------------
  if (!exchange) {
    add({
      id: "gh-eef-file",
      due: fixed ? "2027-01-15" : before(arrival, 230),
      hardDeadline: fixed ? "2027-01-31" : undefined,
      title: { en: "Create your Études en France file and choose your programmes", fr: "Créer votre dossier Études en France et choisir vos formations" },
      detail: {
        en: "On the Études en France platform: create your account, add up to 3 programmes (first-year undergraduate) or 7 (other levels), write your motivation essay, then submit the file for Campus France to check. Deadline for 2027/2028: 15 January 2027, 6 pm (first-year undergraduate, architecture) or 31 January 2027, midnight (2nd/3rd year, Master's).",
        fr: "Sur la plateforme Études en France : créez votre compte, ajoutez jusqu'à 3 formations (1re année de licence) ou 7 (autres niveaux), rédigez votre lettre de motivation, puis soumettez le dossier à Campus France. Date limite 2027/2028 : 15 janvier 2027, 18 h (1re année de licence, architecture) ou 31 janvier 2027, minuit (2e/3e année, master).",
      },
      link: SRC.calendar,
      documents: [PRE_DOCS.passport, PRE_DOCS.degree, PRE_DOCS.transcript],
      confirm: otherIntake,
    });
  } else {
    add({
      id: "gh-eef-exchange",
      due: before(arrival, 150),
      title: { en: "Record your exchange admission in Études en France", fr: "Enregistrer votre admission en échange sur Études en France" },
      detail: {
        en: "Every Ghana resident admitted to a French higher-education school goes through Études en France. Once your host school has admitted you, choose \"I already have an admission\" on the platform.",
        fr: "Tout résident du Ghana admis dans un établissement supérieur français passe par Études en France. Une fois admis·e par l'école d'accueil, choisissez « J'ai déjà une admission » sur la plateforme.",
      },
      link: SRC.visaPage,
      documents: [PRE_DOCS.passport, PRE_DOCS.degree, PRE_DOCS.transcript],
      confirm: {
        en: "Campus France Ghana's pages don't describe the exchange route on its own. Check the steps with Campus France Ghana and your home university's international office.",
        fr: "Les pages de Campus France Ghana ne décrivent pas la procédure d'échange à part. Vérifiez les étapes auprès de Campus France Ghana et du service international de votre université.",
      },
    });
  }
  const fileTask = exchange ? "gh-eef-exchange" : "gh-eef-file";

  add({
    id: "gh-eef-fee",
    due: exchange || !fixed ? before(arrival, exchange ? 140 : 225) : "2027-01-31",
    title: { en: "Pay the 700 GHS Études en France fee", fr: "Payer les frais Études en France de 700 GHS" },
    detail: {
      en: "Cash deposit only, to \"Institut français du Ghana\" at Société Générale Ghana (account number on the Campus France Ghana page). Payment description: \"EEF number - Full name of Applicant\". Not paid by Erasmus+ students, French government or EU scholarship holders, and French Baccalaureate holders.",
      fr: "Dépôt en espèces uniquement, au nom de « Institut français du Ghana » à la Société Générale Ghana (numéro de compte sur la page de Campus France Ghana). Libellé : « numéro EEF - nom complet du candidat ». Non payé par les étudiants Erasmus+, les boursiers du gouvernement français ou de l'UE et les titulaires du baccalauréat français.",
    },
    link: SRC.calendar,
    dependencies: [fileTask],
    confirm: otherIntake,
  });

  add({
    id: "gh-eef-interview",
    due: exchange || !fixed ? before(arrival, exchange ? 120 : 200) : "2027-05-14",
    title: { en: "Attend your Campus France interview", fr: "Passer votre entretien Campus France" },
    detail: {
      en: "After your payment is checked, Campus France Ghana emails the date, time and place. It lasts 25 to 30 minutes: your studies so far, why this programme, and your career plans. Offices in Accra (Alliance Française, 9 Caseley Hayford Rd) and Kumasi (KNUST).",
      fr: "Après vérification du paiement, Campus France Ghana envoie par e-mail la date, l'heure et le lieu. Il dure 25 à 30 minutes : votre parcours, le choix de la formation et votre projet professionnel. Bureaux à Accra (Alliance Française, 9 Caseley Hayford Rd) et Kumasi (KNUST).",
    },
    link: SRC.calendar,
    dependencies: ["gh-eef-fee"],
    confirm: otherIntake,
  });

  // --- Admission ---------------------------------------------------------------
  if (!exchange) {
    add({
      id: "gh-accept-offer",
      due: fixed ? "2027-05-31" : before(arrival, 90),
      title: { en: "Accept one offer in Études en France", fr: "Accepter une offre sur Études en France" },
      detail: {
        en: "Log in, open the third tab, choose \"I already have an admission\", then \"An acceptance letter issued by the Etudes en France portal\", pick the programme and save. You can't change it afterwards. The proof of admission it generates is the admission letter for your visa.",
        fr: "Connectez-vous, ouvrez le 3e onglet, choisissez « J'ai déjà une admission », puis « Une lettre d'acceptation émise par la plateforme », sélectionnez la formation et enregistrez. Ce choix est définitif. L'attestation générée sert de lettre d'admission pour le visa.",
      },
      link: SRC.afterAdmission,
      dependencies: ["gh-eef-interview"],
      confirm: join(fixed ? {
        en: "Deadline: one Campus France Ghana page says 31 May, another 7 June 2027. Accept by 31 May to be safe.",
        fr: "Date limite : une page de Campus France Ghana indique le 31 mai, une autre le 7 juin 2027. Acceptez avant le 31 mai par prudence.",
      } : undefined, otherIntake),
    });
  }
  const admitted = exchange ? "gh-eef-interview" : "gh-accept-offer";

  // --- Visa ----------------------------------------------------------------------
  add({
    id: "gh-blocked-account",
    due: before(arrival, 75),
    title: { en: "Open a blocked account in Ghana for your whole stay", fr: "Ouvrir un compte bloqué au Ghana pour tout votre séjour" },
    detail: {
      en: "Without a scholarship, the embassy only accepts a bank statement for a personal blocked (escrow) account opened in Ghana in your name, with enough for the whole stay, plus a bank letter saying the money is blocked for your stay and can be wired to a French account. Any other proof counts as a missing document. Scholarship holders: a certificate with the amount and duration instead.",
      fr: "Sans bourse, l'ambassade n'accepte qu'un relevé de compte bloqué (séquestre) personnel ouvert au Ghana à votre nom, couvrant tout le séjour, avec une lettre de la banque indiquant que l'argent est bloqué pour le séjour et peut être viré sur un compte en France. Tout autre justificatif est considéré comme manquant. Boursiers : une attestation de bourse avec le montant et la durée.",
    },
    link: SRC.checklist,
    documents: [PRE_DOCS.blocked],
    confirm: {
      en: "The amount per month: Campus France Ghana's 2024 checklist says €615; service-public.fr (checked 18 Dec 2026) says €891.80. Ask Campus France Ghana which amount to put in the account before you open it.",
      fr: "Le montant par mois : la liste 2024 de Campus France Ghana indique 615 € ; service-public.fr (vérifié le 18 déc. 2026) indique 891,80 €. Demandez à Campus France Ghana quel montant prévoir avant d'ouvrir le compte.",
    },
  });

  add({
    id: "gh-first-housing",
    due: before(arrival, 75),
    title: { en: "Find housing for your first 3 months (needed for the visa)", fr: "Trouver un logement pour vos 3 premiers mois (nécessaire au visa)" },
    detail: {
      en: "The visa needs proof of accommodation for at least 3 months: a hotel booking, a letter from your school or host, or a letter explaining your plan. A private host gives a signed letter, a proof of address in their name and a copy of their ID. Where to look: your school's housing office, Crous residences (trouverunlogement.lescrous.fr) and Lokaviz. No guarantor in France: Visale. Never pay before you have a signed contract; use the Scam check on any listing.",
      fr: "Le visa demande un justificatif d'hébergement d'au moins 3 mois : réservation d'hôtel, lettre de l'école ou de l'hébergeur, ou lettre expliquant votre solution. Un hébergeur privé fournit une lettre signée, un justificatif de domicile à son nom et une copie de sa pièce d'identité. Où chercher : service logement de l'école, résidences Crous (trouverunlogement.lescrous.fr) et Lokaviz. Pas de garant en France : Visale. Ne payez jamais sans contrat signé ; passez toute annonce au vérificateur d'arnaque.",
    },
    link: SRC.housing,
    documents: [PRE_DOCS.stay],
    confirm: {
      en: "Crous and Visale's own sites couldn't be checked: confirm their dates and whether you can apply from Ghana.",
      fr: "Les sites du Crous et de Visale n'ont pas pu être vérifiés : confirmez leurs dates et si vous pouvez faire la demande depuis le Ghana.",
    },
  });

  add({
    id: "gh-visa-apply",
    due: before(arrival, 60),
    title: { en: "Fill in the France-Visas form and book your VFS appointment", fr: "Remplir le formulaire France-Visas et prendre rendez-vous chez VFS" },
    detail: {
      en: "Fill in the long-stay student visa form on france-visas.gouv.fr, then book an appointment with VFS Global and pay 301 GHS (mobile money or bank deposit). Apply at least 2 months before you leave: there is no express visa.",
      fr: "Remplissez le formulaire de visa long séjour étudiant sur france-visas.gouv.fr, puis prenez rendez-vous chez VFS Global et payez 301 GHS (mobile money ou dépôt bancaire). Déposez au moins 2 mois avant le départ : il n'y a pas de visa express.",
    },
    link: SRC.afterAdmission,
    dependencies: [admitted, "gh-blocked-account", "gh-first-housing"],
    documents: [PRE_DOCS.form],
    confirm: {
      en: "France-Visas couldn't be checked automatically: confirm the appointment fee there before paying.",
      fr: "France-Visas n'a pas pu être vérifié automatiquement : confirmez-y les frais avant de payer.",
    },
  });

  add({
    id: "gh-visa-appointment",
    due: before(arrival, 50),
    title: { en: "Go to your visa appointment (VFS, One Airport Square, Accra)", fr: "Aller au rendez-vous visa (VFS, One Airport Square, Accra)" },
    detail: {
      en: "Bring originals and copies of everything on the checklist. Visa fee: the value of €50, in cedis and cash only (free for French government scholarship holders). Missing documents can lead to refusal.",
      fr: "Apportez les originaux et copies de toute la liste. Frais de visa : l'équivalent de 50 €, en cedis et en espèces uniquement (gratuit pour les boursiers du gouvernement français). Un document manquant peut entraîner un refus.",
    },
    link: SRC.checklist,
    dependencies: ["gh-visa-apply"],
    documents: [PRE_DOCS.form, PRE_DOCS.photos, PRE_DOCS.passport, PRE_DOCS.birth, PRE_DOCS.eefSlip, PRE_DOCS.degree, PRE_DOCS.transcript, PRE_DOCS.blocked, PRE_DOCS.stay, PRE_DOCS.cvec],
    confirm: {
      en: "Confirm the centre's address and the visa fee on France-Visas before your appointment.",
      fr: "Vérifiez l'adresse du centre et les frais de visa sur France-Visas avant le rendez-vous.",
    },
  });

  return tasks.sort((x, y) => x.due.localeCompare(y.due));
}

/** Stage of each before-departure task. */
export const PRE_DEPARTURE_STAGES: Record<string, "apply" | "admission" | "visa"> = {
  "gh-eef-file": "apply",
  "gh-eef-fee": "apply",
  "gh-eef-interview": "apply",
  "gh-eef-exchange": "apply",
  "gh-accept-offer": "admission",
  "gh-blocked-account": "visa",
  "gh-first-housing": "visa",
  "gh-visa-apply": "visa",
  "gh-visa-appointment": "visa",
};
