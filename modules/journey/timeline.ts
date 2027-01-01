// Personalised, branched to-do list. Deterministic rules, no AI call, so it's free and predictable.
import { CITIES, type CityId } from "../../lib/cities.ts";

export type Housing = "crous" | "private" | "homestay" | "none";
/** "ghanaian" follows the standard non-EU rules (no bilateral regime); it is a clearer label for that audience. */
export type Nationality = "eu" | "algerian" | "ghanaian" | "other";
/** other-card: a residence permit card that isn't a student one. The student is settled, not new. */
export type Status = "vls-ts-student" | "student-renewal" | "aps" | "talent" | "other" | "other-card";

export interface Profile {
  city: CityId;
  nationality: Nationality;
  status: Status; // ignored for EU/EEA/Swiss citizens
  housing: Housing;
  hasBank: boolean;
  arrivalDate: string; // YYYY-MM-DD (or "today" for people already settled)
  permitExpiry?: string; // YYYY-MM-DD, end date of the visa / current card
  crousScholarship: boolean;
}

type L = { en: string; fr: string };

export interface Doc {
  id: string;
  label: L;
}

export interface Task {
  id: string;
  due: string; // YYYY-MM-DD recommended date
  hardDeadline?: string; // legal deadline, if any
  title: L;
  detail: L;
  link: string;
  urgent?: boolean;
  dependencies: string[]; // task ids that must be checked first
  documents: Doc[];
  /** YYYY-MM-DD. Before this date the step can't be done yet (the tax declaration opens in April). */
  opensOn?: string;
  /** Stays "overdue" after its date instead of becoming "when you can" (lateness.ts). */
  strictDue?: boolean;
  /** YYYY-MM-DD the official source was last checked (shown on the task). */
  checked?: string;
  /** What still has to be confirmed with the official source. Shown as "To be confirmed". */
  confirm?: L;
}

/** In the order the permit question lists them. */
export const STATUS_LABELS: Record<Status, L> = {
  "vls-ts-student": { en: "Student visa, first year (VLS-TS in my passport)", fr: "Visa étudiant, 1re année (VLS-TS dans mon passeport)" },
  "student-renewal": { en: "Student residence permit card (titre de séjour étudiant)", fr: "Carte de séjour étudiant (titre de séjour)" },
  "other-card": { en: "Another residence permit card", fr: "Une autre carte de séjour" },
  talent: { en: "Talent passport (passeport talent)", fr: "Passeport talent" },
  aps: { en: "Graduate job-search permit (APS / recherche d'emploi)", fr: "Titre recherche d'emploi / création d'entreprise (APS)" },
  other: { en: "Another long-stay visa, just arrived", fr: "Un autre visa long séjour, je viens d'arriver" },
};

const DAY = 24 * 60 * 60 * 1000;

function parse(d: string): Date {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
}
export function fmt(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * DAY);
}
function addMonths(d: Date, n: number): Date {
  const r = new Date(d);
  const day = r.getUTCDate();
  r.setUTCDate(1);
  r.setUTCMonth(r.getUTCMonth() + n);
  const last = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  r.setUTCDate(Math.min(day, last));
  return r;
}
function endOfMonth(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
}

const doc = (id: string, en: string, fr: string): Doc => ({ id, label: { en, fr } });

const DOCS = {
  passportVisa: doc("passport-visa", "Passport with your visa page", "Passeport avec la page du visa"),
  passport: doc("passport", "Passport (valid for the whole year)", "Passeport (valable toute l'année)"),
  entryStamp: doc("entry-stamp", "Date of entry to France (stamp or boarding pass)", "Date d'entrée en France (tampon ou carte d'embarquement)"),
  address: doc("address", "Proof of address less than 3 months old", "Justificatif de domicile de moins de 3 mois"),
  card100: doc("card", "Bank card to pay the tax online", "Carte bancaire pour payer la taxe en ligne"),
  emailPhone: doc("email-phone", "Email address and phone number you check", "Adresse e-mail et téléphone consultés régulièrement"),
  enrolment: doc("enrolment", "Enrolment certificate (certificat de scolarité)", "Certificat de scolarité"),
  birth: doc("birth", "Full birth certificate (with translation if not in French)", "Acte de naissance intégral (traduit s'il n'est pas en français)"),
  rib: doc("rib", "French bank details (RIB)", "RIB (relevé d'identité bancaire)"),
  visaProof: doc("visa-proof", "Visa validation confirmation or residence permit", "Attestation de validation du visa ou titre de séjour"),
  lease: doc("lease", "Signed lease or Crous housing contract", "Bail signé ou contrat de logement Crous"),
  resources: doc("resources", "Proof of resources (about 891.80 €/month; check the current amount)", "Justificatif de ressources (environ 891,80 €/mois ; vérifiez le montant actuel)"),
  photo: doc("photo", "Digital ID photo code (e-photo from an approved booth)", "Code e-photo (cabine agréée)"),
  transcripts: doc("transcripts", "Transcripts / results from last year", "Relevés de notes de l'année passée"),
  currentPermit: doc("current-permit", "Current residence permit or validated VLS-TS", "Titre de séjour actuel ou VLS-TS validé"),
  scholarship: doc("scholarship", "Crous scholarship notice (for the exemption)", "Notification de bourse Crous (pour l'exonération)"),
  hostLetter: doc("host-letter", "Signed attestation d'hébergement from your host", "Attestation d'hébergement signée par l'hébergeur"),
  hostId: doc("host-id", "Copy of your host's ID", "Copie de la pièce d'identité de l'hébergeur"),
  hostBill: doc("host-bill", "Recent utility bill in your host's name", "Facture récente au nom de l'hébergeur"),
  guarantor: doc("guarantor", "Guarantor or Visale certificate", "Garant ou attestation Visale"),
  diploma: doc("diploma", "Diploma or certificate of success", "Diplôme ou attestation de réussite"),
  contract: doc("contract", "Job contract or written job offer", "Contrat de travail ou promesse d'embauche"),
  income: doc("income", "Your income for the reference year (often zero for newcomers)", "Vos revenus de l'année de référence (souvent zéro à l'arrivée)"),
  payslips: doc("payslips", "Payslips, if you worked (fiches de paie)", "Fiches de paie, si vous avez travaillé"),
};

/** Card holders who have lived in France for a while: no newcomer steps, and the journey is planned from today. */
export const SETTLED_STATUSES: readonly Status[] = ["student-renewal", "aps", "other-card"];
export const isSettledProfile = (p: Pick<Profile, "nationality" | "status">) => p.nationality !== "eu" && SETTLED_STATUSES.includes(p.status);

/**
 * Official tax declaration dates, by the year they are filed in. Add a year only once impots.gouv.fr
 * has published it. paper: deadline for the paper form 2042 (the earliest). online: by department number.
 */
export const TAX_DATES: Record<number, { opens: string; paper: string; online: { upTo19: string; upTo54: string; from55: string } }> = {
  2026: { opens: "2026-04-09", paper: "2026-05-19", online: { upTo19: "2026-05-21", upTo54: "2026-05-28", from55: "2026-06-04" } },
};

/**
 * The spring the next tax declaration is filed in: this year until 30 June, next year from 1 July.
 * For a student who isn't settled, never earlier than the year after arrival.
 */
export function taxYear(p: Profile, today: string): number {
  const y = Number(today.slice(0, 4));
  const c = today.slice(5) <= "06-30" ? y : y + 1;
  return isSettledProfile(p) ? c : Math.max(c, Number(p.arrivalDate.slice(0, 4)) + 1);
}

/** The academic year a date falls in, by its first calendar year: from 1 July, the new year. */
export function academicYear(today: string): number {
  const y = Number(today.slice(0, 4));
  return today.slice(5) >= "07-01" ? y : y - 1;
}

const MONTHS = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  fr: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
};
/** "19 May 2026" / "19 mai 2026", for dates written inside a sentence. */
function longDate(d: string, lang: "en" | "fr"): string {
  const [y, m, day] = d.split("-").map(Number);
  return `${day} ${MONTHS[lang][m - 1]} ${y}`;
}

/**
 * @param today YYYY-MM-DD. Only the yearly tax step depends on it. Defaults to the arrival date,
 * so the function stays pure; screens and the calendar pass the real date.
 */
export function buildTimeline(p: Profile, today: string = p.arrivalDate): Task[] {
  const start = parse(p.arrivalDate);
  const eu = p.nationality === "eu";
  const algerian = p.nationality === "algerian";
  const status: Status | null = eu ? null : p.status;
  const isStudent = eu || status === "vls-ts-student" || status === "student-renewal";
  /** Everyone we treat as a student, including holders of another card (our users study). */
  const studies = isStudent || status === "other-card";
  const newcomer = eu || status === "vls-ts-student" || status === "talent" || status === "other";
  const settled = isSettledProfile(p);
  const city = CITIES[p.city] ?? CITIES.other;
  const tasks: Task[] = [];
  const add = (t: Omit<Task, "dependencies" | "documents"> & Partial<Pick<Task, "dependencies" | "documents">>) =>
    tasks.push({ dependencies: [], documents: [], ...t });

  // --- Housing / address ---------------------------------------------------
  if (p.housing === "none") {
    add({
      id: "housing",
      due: fmt(start),
      urgent: true,
      title: { en: "Secure a place to live (even temporary)", fr: "Trouver un logement (même temporaire)" },
      detail: {
        en: `An address unlocks the bank, CAF and the préfecture. Apply to ${city.crous.name} (cheapest, but in high demand) and look on student platforms such as Studapart and Lokaviz. No French guarantor? Visale is a free guarantor for tenants under 30, international students included. Never pay before visiting and signing. No place tonight: call 115.`,
        fr: `Une adresse débloque la banque, la CAF et la préfecture. Faites une demande au ${city.crous.name} (le moins cher, mais très demandé) et cherchez sur les plateformes étudiantes comme Studapart et Lokaviz. Pas de garant en France ? Visale est un garant gratuit pour les locataires de moins de 30 ans, étudiants internationaux compris. Ne payez jamais avant d'avoir visité et signé. Sans abri ce soir : appelez le 115.`,
      },
      link: "https://trouverunlogement.lescrous.fr",
      documents: [DOCS.passport, DOCS.enrolment, DOCS.guarantor, DOCS.resources],
    });
  }
  if (p.housing === "homestay") {
    add({
      id: "attestation-hebergement",
      due: fmt(addDays(start, 3)),
      title: { en: "Get an attestation d'hébergement from your host", fr: "Obtenir une attestation d'hébergement de votre hébergeur" },
      detail: {
        en: "Works as proof of address for the bank, préfecture and most procedures.",
        fr: "Sert de justificatif de domicile pour la banque, la préfecture et la plupart des démarches.",
      },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2231",
      documents: [DOCS.hostLetter, DOCS.hostId, DOCS.hostBill],
    });
  }
  const addressTask = p.housing === "none" ? ["housing"] : p.housing === "homestay" ? ["attestation-hebergement"] : [];

  // --- Everyday setup for newcomers ----------------------------------------
  if (newcomer) {
    add({
      id: "phone",
      due: fmt(addDays(start, 3)),
      title: { en: "Get a French phone number", fr: "Obtenir un numéro français" },
      detail: {
        en: "A prepaid or no-contract SIM is enough. You'll need it for SMS codes on every official site.",
        fr: "Une carte SIM prépayée ou sans engagement suffit. Indispensable pour les codes SMS des sites officiels.",
      },
      link: "https://www.service-public.gouv.fr",
    });
    add({
      id: "transport",
      due: fmt(addDays(start, 7)),
      title: { en: `Get a transport pass: ${city.transport.network}`, fr: `Prendre un abonnement transport : ${city.transport.network}` },
      detail: city.transport.studentPass,
      link: city.transport.url,
    });
  }

  // --- Insurance for the home and for damage to others ------------------------
  // Neither covers medical costs: that is the health step.
  if (p.housing === "crous" || p.housing === "private") {
    add({
      id: "home-insurance",
      due: fmt(settled ? addDays(start, 7) : start),
      title: { en: "Get home insurance (assurance habitation)", fr: "Souscrire une assurance habitation" },
      detail: {
        en: "As a tenant you must insure your home, at least for \"risques locatifs\" (fire, explosion, water damage). The landlord can ask for the certificate when handing over the keys, then once a year. This minimum doesn't cover your own belongings. It applies to Crous rooms too.",
        fr: "En tant que locataire, vous devez assurer votre logement, au minimum pour les « risques locatifs » (incendie, explosion, dégât des eaux). Le propriétaire peut demander l'attestation à la remise des clés, puis chaque année. Ce minimum ne couvre pas vos propres affaires. C'est aussi valable pour un logement Crous.",
      },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/F1349",
      documents: [DOCS.lease],
    });
  }
  if (studies) {
    add({
      id: "civil-liability",
      due: fmt(addDays(start, 14)),
      title: { en: "Check your civil liability insurance (responsabilité civile)", fr: "Vérifier votre assurance responsabilité civile" },
      detail: {
        en: "It covers damage you cause to other people. It isn't required by law for every student, but it is strongly advised for an internship, and schools can ask for the certificate. It is often included in home insurance, but not always: check your contract before buying a separate one. Otherwise ask your home insurer or a student insurer, and keep the \"attestation de responsabilité civile\".",
        fr: "Elle couvre les dommages que vous causez à d'autres personnes. Elle n'est pas obligatoire pour tous les étudiants, mais elle est fortement conseillée pour un stage, et les écoles peuvent demander l'attestation. Elle est souvent incluse dans l'assurance habitation, mais pas toujours : vérifiez votre contrat avant d'en prendre une à part. Sinon, demandez à votre assureur habitation ou à un assureur étudiant, et gardez l'« attestation de responsabilité civile ».",
      },
      link: "https://www.enseignementsup-recherche.gouv.fr/fr/guide-du-stage-etudiant-100419",
    });
  }

  // --- Immigration ----------------------------------------------------------
  if (status === "vls-ts-student" || status === "talent" || status === "other") {
    if (algerian && status === "vls-ts-student") {
      add({
        id: "residence-certificate",
        due: fmt(addDays(start, 14)),
        urgent: true,
        title: { en: "Apply online for your certificat de résidence étudiant (Algerian)", fr: "Demander en ligne votre certificat de résidence étudiant (Algérien)" },
        detail: {
          en: "Algerian students don't validate a VLS-TS: you request a 1-year residence certificate on ANEF (about 150 €). Do it early, your visa is short.",
          fr: "Les étudiants algériens ne valident pas de VLS-TS : demandez un certificat de résidence d'1 an sur l'ANEF (environ 150 €). Faites-le tôt, votre visa est court.",
        },
        link: "https://www.service-public.gouv.fr/particuliers/vosdroits/F15799",
        dependencies: addressTask,
        documents: [DOCS.passportVisa, DOCS.photo, DOCS.address, DOCS.enrolment, DOCS.resources],
      });
    } else {
      const toRequest = status === "other"
        ? {
            en: " If your visa says \"carte de séjour à solliciter\", it isn't a VLS-TS, so don't validate it online: request a residence card within 2 months of arrival (service-public.gouv.fr/particuliers/vosdroits/F16162).",
            fr: " Si votre visa porte la mention « carte de séjour à solliciter », ce n'est pas un VLS-TS, ne le validez donc pas en ligne : demandez une carte de séjour dans les 2 mois suivant l'arrivée (service-public.gouv.fr/particuliers/vosdroits/F16162).",
          }
        : { en: "", fr: "" };
      add({
        id: "visa-validation",
        due: fmt(addDays(start, 7)),
        hardDeadline: fmt(addMonths(start, 3)),
        urgent: true,
        title: { en: "Validate your VLS-TS visa online (100 € tax)", fr: "Valider votre visa VLS-TS en ligne (taxe 100 €)" },
        detail: {
          en: (status === "talent"
            ? "For a talent passport visa of less than 12 months. Official ANEF site only. Legal deadline: 3 months after arrival."
            : "Official ANEF site only. Legal deadline: 3 months after arrival. Keep the confirmation PDF.") + toRequest.en,
          fr: (status === "talent"
            ? "Pour un visa passeport talent de moins de 12 mois. Uniquement sur l'ANEF. Délai légal : 3 mois après l'arrivée."
            : "Uniquement sur le site officiel ANEF. Délai légal : 3 mois après l'arrivée. Gardez le PDF de confirmation.") + toRequest.fr,
        },
        link: "https://www.service-public.gouv.fr/particuliers/vosdroits/R52684",
        dependencies: addressTask,
        documents: [DOCS.passportVisa, DOCS.entryStamp, DOCS.address, DOCS.emailPhone, DOCS.card100],
      });
    }
  }

  if (status === "vls-ts-student" || status === "student-renewal" || status === "talent" || status === "other") {
    const expiry = p.permitExpiry ? parse(p.permitExpiry) : addMonths(start, 12);
    // Settled with no end date: the date is a guess, so no legal deadline is shown.
    const guessed = settled && !p.permitExpiry;
    const fee = status === "talent"
      ? { en: "about 250 €", fr: "environ 250 €" }
      : { en: "about 100 € + stamp duty", fr: "environ 100 € + droit de timbre" };
    add({
      id: "renewal",
      due: fmt(addMonths(expiry, -4)),
      ...(guessed ? {} : { hardDeadline: fmt(addMonths(expiry, -2)) }),
      urgent: true,
      title: { en: "Apply to renew your residence permit on ANEF", fr: "Demander le renouvellement de votre titre de séjour sur ANEF" },
      detail: guessed
        ? {
            en: `Window opens 4 months before your permit ends and closes 2 months before; late costs an extra 180 €. Fee ${fee.en}. We don't know your end date yet, so this date is an estimate: add the end date in Profile.`,
            fr: `La fenêtre ouvre 4 mois avant la fin de votre titre et ferme 2 mois avant ; en retard, +180 €. Coût ${fee.fr}. Nous ne connaissons pas encore votre date de fin : cette date est une estimation. Ajoutez la date de fin dans Profil.`,
          }
        : {
            en: `Window opens 4 months before expiry (${fmt(expiry)}) and closes 2 months before; late costs an extra 180 €. Fee ${fee.en}. ${p.permitExpiry ? "" : "Enter your permit end date for an exact date."}`.trim(),
            fr: `La fenêtre ouvre 4 mois avant l'expiration (${fmt(expiry)}) et ferme 2 mois avant ; en retard, +180 €. Coût ${fee.fr}. ${p.permitExpiry ? "" : "Indiquez la date de fin de votre titre pour une date exacte."}`.trim(),
          },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/R57629",
      documents: isStudent
        ? [DOCS.passport, DOCS.currentPermit, DOCS.photo, DOCS.address, DOCS.enrolment, DOCS.transcripts, DOCS.resources]
        : [DOCS.passport, DOCS.currentPermit, DOCS.photo, DOCS.address, DOCS.contract],
    });
  }

  if (status === "other-card") {
    // Each type of card has its own route, so no fixed legal deadline is given here.
    const expiry = p.permitExpiry ? parse(p.permitExpiry) : addMonths(start, 12);
    const when = p.permitExpiry
      ? { en: `Your card ends on ${longDate(p.permitExpiry, "en")}.`, fr: `Votre carte se termine le ${longDate(p.permitExpiry, "fr")}.` }
      : { en: "We don't know when your card ends, so this date is an estimate: add the end date in Profile.", fr: "Nous ne savons pas quand votre carte se termine : cette date est une estimation. Ajoutez la date de fin dans Profil." };
    add({
      id: "renewal",
      due: fmt(addMonths(expiry, -4)),
      urgent: true,
      title: { en: "Renew your residence permit before it ends", fr: "Renouveler votre titre de séjour avant sa fin" },
      detail: {
        en: `Apply well before your card ends. Each type of card has its own route and documents: check yours on service-public.gouv.fr. ${when.en}`,
        fr: `Faites la demande bien avant la fin de votre carte. Chaque type de carte a sa propre démarche et ses propres documents : vérifiez la vôtre sur service-public.gouv.fr. ${when.fr}`,
      },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/R57629",
      documents: [DOCS.passport, DOCS.currentPermit, DOCS.photo, DOCS.address],
    });
  }

  if (status === "aps") {
    const expiry = p.permitExpiry ? parse(p.permitExpiry) : addMonths(start, 12);
    // No end date given: the date is a guess, so no legal deadline is shown.
    const known = !!p.permitExpiry;
    add({
      id: "aps-change-status",
      due: fmt(addMonths(expiry, -3)),
      ...(known ? { hardDeadline: fmt(expiry) } : {}),
      urgent: true,
      title: { en: "Found a job? Apply for a change of status before your card ends", fr: "Un emploi ? Demandez un changement de statut avant la fin de votre titre" },
      detail: known
        ? {
            en: `Your job-search card lasts 1 year and can't be renewed (ends ${fmt(expiry)}). A job linked to your studies paying more than about 2,846 € gross/month can lead to a salarié or talent card; a company project to an entrepreneur card.`,
            fr: `Votre titre recherche d'emploi dure 1 an et n'est pas renouvelable (fin le ${fmt(expiry)}). Un emploi lié à vos études payé plus d'environ 2 846 € brut/mois permet un titre salarié ou talent ; un projet d'entreprise, un titre entrepreneur.`,
          }
        : {
            en: "Your job-search card lasts 1 year and can't be renewed. A job linked to your studies paying more than about 2,846 € gross/month can lead to a salarié or talent card; a company project to an entrepreneur card. We don't know your end date yet, so this date is an estimate: add the end date in Profile.",
            fr: "Votre titre recherche d'emploi dure 1 an et n'est pas renouvelable. Un emploi lié à vos études payé plus d'environ 2 846 € brut/mois permet un titre salarié ou talent ; un projet d'entreprise, un titre entrepreneur. Nous ne connaissons pas encore votre date de fin : cette date est une estimation. Ajoutez la date de fin dans Profil.",
          },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/F17319",
      documents: [DOCS.passport, DOCS.currentPermit, DOCS.diploma, DOCS.contract, DOCS.address, DOCS.photo],
    });
  }

  // --- Student-only -----------------------------------------------------------
  if (studies) {
    add({
      id: "cvec",
      due: fmt(addDays(start, 7)),
      title: p.crousScholarship
        ? { en: "Get your CVEC exemption certificate (scholarship holder)", fr: "Obtenir votre attestation d'exonération CVEC (boursier)" }
        : { en: "Pay this year's CVEC (105 € for 2026-2027) and download the certificate", fr: "Payer la CVEC de l'année (105 € pour 2026-2027) et télécharger l'attestation" },
      detail: {
        en: "Paid once per academic year, before you enrol or re-enrol, at every level (bachelor's, master's and so on) in initial training. Not concerned: BTS in a lycée, continuing education, and exchange students who pay no tuition fees in France. Pay on cvec.etudiant.gouv.fr (you sign in with a messervices.etudiant.gouv.fr account), or in cash at a post office.",
        fr: "Une fois par année universitaire, avant l'inscription ou la réinscription, à tous les niveaux (licence, master, etc.) en formation initiale. Non concernés : BTS en lycée, formation continue, et étudiants en échange qui ne paient pas de frais d'inscription en France. Paiement sur cvec.etudiant.gouv.fr (connexion avec un compte messervices.etudiant.gouv.fr), ou en espèces dans un bureau de poste.",
      },
      link: "https://www.messervices.etudiant.gouv.fr",
      documents: p.crousScholarship ? [DOCS.emailPhone, DOCS.scholarship] : [DOCS.emailPhone, DOCS.card100],
    });
  }

  if (newcomer) {
    add(
      eu
        ? {
            id: "health",
            due: fmt(addDays(start, 14)),
            title: { en: "Check your European Health Insurance Card (EHIC)", fr: "Vérifier votre carte européenne d'assurance maladie" },
            detail: {
              en: "It must be valid for the whole academic year. If not, request one at home or register on etudiant-etranger.ameli.fr.",
              fr: "Elle doit être valable toute l'année universitaire. Sinon, demandez-la dans votre pays ou inscrivez-vous sur etudiant-etranger.ameli.fr.",
            },
            link: "https://www.etudiant.gouv.fr/fr/la-securite-sociale-pour-les-etudiants-internationaux-217",
          }
        : {
            id: "health",
            due: fmt(addDays(start, 14)),
            title: { en: "Register for health insurance (free)", fr: "S'inscrire à l'Assurance Maladie (gratuit)" },
            detail: isStudent
              ? { en: "On etudiant-etranger.ameli.fr once you have your enrolment certificate.", fr: "Sur etudiant-etranger.ameli.fr dès que vous avez votre certificat de scolarité." }
              : { en: "Through your employer or on ameli.fr. Call 3646 for help in English.", fr: "Via votre employeur ou sur ameli.fr. Appelez le 3646 pour de l'aide." },
            link: isStudent ? "https://etudiant-etranger.ameli.fr" : "https://www.ameli.fr",
            dependencies: isStudent ? ["cvec"] : [],
            documents: isStudent
              ? [DOCS.passportVisa, DOCS.visaProof, DOCS.enrolment, DOCS.birth, DOCS.rib, DOCS.address]
              : [DOCS.passportVisa, DOCS.visaProof, DOCS.birth, DOCS.rib, DOCS.address],
          },
    );
    if (!eu) {
      add({
        id: "carte-vitale",
        due: fmt(addDays(start, 45)),
        title: { en: "Create your ameli account and order your carte Vitale", fr: "Créer votre compte ameli et commander votre carte Vitale" },
        detail: {
          en: "Once your social security number arrives. Then declare a médecin traitant (GP).",
          fr: "Dès réception de votre numéro de sécurité sociale. Puis déclarez un médecin traitant.",
        },
        link: "https://www.ameli.fr",
        dependencies: ["health"],
      });
    }
  }

  // --- Money ------------------------------------------------------------------
  if (!p.hasBank) {
    add({
      id: "bank",
      due: fmt(addDays(start, 14)),
      title: { en: "Open a bank account (get a RIB)", fr: "Ouvrir un compte bancaire (obtenir un RIB)" },
      detail: {
        en: "Needed for CAF, rent and salary. Refused? Ask for a written refusal and use the free Banque de France 'droit au compte'.",
        fr: "Nécessaire pour la CAF, le loyer et le salaire. Refus ? Demandez un refus écrit et utilisez le « droit au compte » gratuit de la Banque de France.",
      },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2417",
      dependencies: addressTask,
      documents: [DOCS.passportVisa, DOCS.visaProof, DOCS.address, DOCS.enrolment],
    });
  }

  if (p.housing === "crous" || p.housing === "private") {
    add({
      id: "caf",
      due: fmt(endOfMonth(addDays(start, 14))),
      title: { en: `Apply for CAF housing aid (${city.caf})`, fr: `Demander l'aide au logement (${city.caf})` },
      detail: {
        en: "Apply in the month you move in: aid isn't paid for months before you apply.",
        fr: "Faites la demande le mois de votre emménagement : l'aide n'est pas versée pour les mois antérieurs.",
      },
      link: "https://www.caf.fr",
      dependencies: ["bank", "visa-validation", "residence-certificate"],
      documents: [DOCS.passport, DOCS.visaProof, DOCS.lease, DOCS.rib, DOCS.birth, DOCS.income],
    });
  }

  // --- Work rules -------------------------------------------------------------
  if (status === "vls-ts-student" || status === "student-renewal") {
    add({
      id: "work",
      due: fmt(addDays(start, 7)),
      title: algerian
        ? { en: "Before taking a job: get a work authorisation (Algerian agreement)", fr: "Avant de travailler : obtenir une autorisation de travail (accord franco-algérien)" }
        : { en: "Know your work limit: 964 hours/year", fr: "Connaître votre limite de travail : 964 h/an" },
      detail: algerian
        ? { en: "Algerian students can work up to 50% of full time, with an authorisation.", fr: "Les étudiants algériens peuvent travailler jusqu'à 50 % d'un temps plein, avec une autorisation." }
        : status === "student-renewal"
          ? {
              en: "Your student residence card lets you work up to 964 hours a year with no separate work permit; your employer declares you to the préfecture 2 days before. Keep payslips.",
              fr: "Votre carte de séjour étudiant vous permet de travailler jusqu'à 964 h par an sans autorisation à part ; l'employeur vous déclare à la préfecture 2 jours avant. Gardez vos fiches de paie.",
            }
          : {
              en: "No work permit needed once your visa is validated; your employer declares you to the préfecture 2 days before. Keep payslips.",
              fr: "Pas d'autorisation une fois le visa validé ; l'employeur vous déclare à la préfecture 2 jours avant. Gardez vos fiches de paie.",
            },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2713",
    });
  }

  // --- Every year: tax declaration ----------------------------------------------
  {
    const c = taxYear(p, today);
    const dates = TAX_DATES[c];
    const when = dates
      ? {
          en: `For ${c}: opens ${longDate(dates.opens, "en")}. Paper form by ${longDate(dates.paper, "en")}. Online by ${longDate(dates.online.upTo19, "en")} (departments 01 to 19), ${longDate(dates.online.upTo54, "en")} (20 to 54) or ${longDate(dates.online.from55, "en")} (55 and above, so Nord, Paris and Lyon).`,
          fr: `Pour ${c} : ouverture le ${longDate(dates.opens, "fr")}. Formulaire papier avant le ${longDate(dates.paper, "fr")}. En ligne avant le ${longDate(dates.online.upTo19, "fr")} (départements 01 à 19), le ${longDate(dates.online.upTo54, "fr")} (20 à 54) ou le ${longDate(dates.online.from55, "fr")} (55 et plus, donc Nord, Paris et Lyon).`,
        }
      : { en: "Exact dates are published each spring.", fr: "Les dates exactes sont publiées chaque printemps." };
    add({
      id: "tax-return",
      due: `${c}-04-15`,
      opensOn: `${c}-04-01`,
      ...(dates ? { hardDeadline: dates.paper } : {}),
      strictDue: true,
      title: { en: "File your yearly tax declaration (déclaration de revenus)", fr: "Faire votre déclaration de revenus annuelle" },
      detail: {
        en: `If you live in France, you declare each spring the income of the year before. Your first declaration is the spring after the year you arrived. File even with little or no income: you usually owe nothing, and you get an "avis de non-imposition", which other procedures ask for. The first time, you may not be able to file online: with no tax number or no online access number, ask your tax office (centre des finances publiques) or send the paper form 2042. The paper deadline comes before the online one. Foreign bank accounts are declared too (form 3916). Stayed only a few months, such as a one-semester exchange? Ask the tax office whether you need to file. Missed a past year? Contact the tax office. ${when.en}`,
        fr: `Si vous vivez en France, vous déclarez chaque printemps les revenus de l'année précédente. Votre première déclaration a lieu au printemps qui suit l'année de votre arrivée. Déclarez même avec peu ou pas de revenus : en général vous ne payez rien, et vous recevez un « avis de non-imposition », demandé par d'autres démarches. La première fois, vous ne pourrez peut-être pas déclarer en ligne : sans numéro fiscal ni numéro d'accès en ligne, adressez-vous à votre centre des finances publiques ou envoyez le formulaire papier 2042. La date limite papier est avant celle en ligne. Les comptes bancaires à l'étranger se déclarent aussi (formulaire 3916). Resté·e seulement quelques mois, par exemple un semestre d'échange ? Demandez au centre des finances publiques si vous devez déclarer. Une année oubliée ? Contactez le centre des finances publiques. ${when.fr}`,
      },
      link: "https://www.impots.gouv.fr/particulier/obligations-declaratives",
      documents: [DOCS.passport, ...(eu ? [] : [DOCS.visaProof]), DOCS.address, DOCS.rib, ...(studies ? [DOCS.enrolment] : []), DOCS.payslips],
    });
  }

  // Keep only dependencies that exist for this person.
  const ids = new Set(tasks.map((t) => t.id));
  for (const t of tasks) t.dependencies = t.dependencies.filter((d) => ids.has(d));

  return tasks.sort((a, b) => a.due.localeCompare(b.due) || Number(!!b.urgent) - Number(!!a.urgent));
}

/** A task is locked while any of its dependencies is not done. */
export function isLocked(task: Task, done: ReadonlySet<string> | string[]): boolean {
  const set = done instanceof Set ? done : new Set(done);
  return task.dependencies.some((d) => !set.has(d));
}

function nextDay(d: string): string {
  return fmt(addDays(parse(d), 1));
}

// Fold long lines at 75 octets as RFC 5545 requires (Apple Calendar is strict about it).
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let curLen = 0;
  for (const ch of line) {
    const len = new TextEncoder().encode(ch).length;
    if (curLen + len > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = "";
      curLen = 0;
    }
    cur += ch;
    curLen += len;
  }
  out.push(cur);
  return out.join("\r\n ");
}

/** Calendar events sit on the recommended date; the legal deadline goes in the description. */
export function eventDate(t: Task): string {
  return t.due;
}

export function toICS(tasks: Task[], lang: "en" | "fr"): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[,;]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
  const reminder = lang === "fr" ? "Rappel" : "Reminder";
  const lines = tasks.flatMap((t) => {
    const date = eventDate(t);
    const extra = t.hardDeadline
      ? (lang === "fr" ? `\nDélai légal : ${t.hardDeadline}.` : `\nLegal deadline: ${t.hardDeadline}.`)
      : "";
    const confirm = t.confirm ? (lang === "fr" ? `\nÀ confirmer : ${t.confirm.fr}` : `\nTo be confirmed: ${t.confirm.en}`) : "";
    return [
      "BEGIN:VEVENT",
      `UID:${t.id}-${date.replace(/-/g, "")}@survival-copilot`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${date.replace(/-/g, "")}`,
      `DTEND;VALUE=DATE:${nextDay(date).replace(/-/g, "")}`,
      `SUMMARY:${esc("🧭 " + t.title[lang])}`,
      `DESCRIPTION:${esc(t.detail[lang] + extra + confirm + "\n" + t.link)}`,
      `URL:${t.link}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "TRIGGER:-P3D",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(reminder + ": " + t.title[lang])}`,
      "END:VALARM",
      "END:VEVENT",
    ];
  });
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Survival Copilot//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${lang === "fr" ? "Survival Copilot – démarches" : "Survival Copilot – to-dos"}`,
    ...lines,
    "END:VCALENDAR",
  ]
    .map(fold)
    .join("\r\n") + "\r\n";
}

/** One-tap "add to Google Calendar" link for a single task (all-day event). */
export function googleCalendarUrl(t: Task, lang: "en" | "fr"): string {
  const d = eventDate(t);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: t.title[lang],
    dates: `${d.replace(/-/g, "")}/${nextDay(d).replace(/-/g, "")}`,
    details: `${t.detail[lang]}\n${t.link}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
