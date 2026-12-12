// Personalised, branched to-do list. Deterministic rules, no AI call, so it's free and predictable.
import { CITIES, type CityId } from "../../lib/cities.ts";

export type Housing = "crous" | "private" | "homestay" | "none";
/** "ghanaian" follows the standard non-EU rules (no bilateral regime); it is a clearer label for that audience. */
export type Nationality = "eu" | "algerian" | "ghanaian" | "other";
export type Status = "vls-ts-student" | "student-renewal" | "aps" | "talent" | "other";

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
}

export const STATUS_LABELS: Record<Status, L> = {
  "vls-ts-student": { en: "First-year student visa (VLS-TS étudiant)", fr: "Visa étudiant 1re année (VLS-TS étudiant)" },
  "student-renewal": { en: "Student renewing a titre de séjour", fr: "Étudiant(e) en renouvellement de titre de séjour" },
  aps: { en: "Graduate job-search permit (APS / recherche d'emploi)", fr: "Titre recherche d'emploi / création d'entreprise (APS)" },
  talent: { en: "Talent passport (passeport talent)", fr: "Passeport talent" },
  other: { en: "Other long-stay visa", fr: "Autre visa long séjour" },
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
};

export function buildTimeline(p: Profile): Task[] {
  const start = parse(p.arrivalDate);
  const eu = p.nationality === "eu";
  const algerian = p.nationality === "algerian";
  const status: Status | null = eu ? null : p.status;
  const isStudent = eu || status === "vls-ts-student" || status === "student-renewal";
  const newcomer = eu || status === "vls-ts-student" || status === "talent" || status === "other";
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
        en: `An address unlocks the bank, CAF and the préfecture. Try ${city.crous.name}, student platforms and Visale. Never pay before visiting and signing. No place tonight: call 115.`,
        fr: `Une adresse débloque la banque, la CAF et la préfecture. Essayez ${city.crous.name}, les plateformes étudiantes et Visale. Ne payez jamais avant d'avoir visité et signé. Sans abri ce soir : appelez le 115.`,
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
      add({
        id: "visa-validation",
        due: fmt(addDays(start, 7)),
        hardDeadline: fmt(addMonths(start, 3)),
        urgent: true,
        title: { en: "Validate your VLS-TS visa online (100 € tax)", fr: "Valider votre visa VLS-TS en ligne (taxe 100 €)" },
        detail: {
          en: status === "talent"
            ? "For a talent passport visa of less than 12 months. Official ANEF site only. Legal deadline: 3 months after arrival."
            : "Official ANEF site only. Legal deadline: 3 months after arrival. Keep the confirmation PDF.",
          fr: status === "talent"
            ? "Pour un visa passeport talent de moins de 12 mois. Uniquement sur l'ANEF. Délai légal : 3 mois après l'arrivée."
            : "Uniquement sur le site officiel ANEF. Délai légal : 3 mois après l'arrivée. Gardez le PDF de confirmation.",
        },
        link: "https://www.service-public.gouv.fr/particuliers/vosdroits/R52684",
        dependencies: addressTask,
        documents: [DOCS.passportVisa, DOCS.entryStamp, DOCS.address, DOCS.emailPhone, DOCS.card100],
      });
    }
  }

  if (status === "vls-ts-student" || status === "student-renewal" || status === "talent" || status === "other") {
    const expiry = p.permitExpiry ? parse(p.permitExpiry) : addMonths(start, 12);
    const fee = status === "talent"
      ? { en: "about 250 €", fr: "environ 250 €" }
      : { en: "about 100 € + stamp duty", fr: "environ 100 € + droit de timbre" };
    add({
      id: "renewal",
      due: fmt(addMonths(expiry, -4)),
      hardDeadline: fmt(addMonths(expiry, -2)),
      urgent: true,
      title: { en: "Apply to renew your residence permit on ANEF", fr: "Demander le renouvellement de votre titre de séjour sur ANEF" },
      detail: {
        en: `Window opens 4 months before expiry (${fmt(expiry)}) and closes 2 months before; late costs an extra 180 €. Fee ${fee.en}. ${p.permitExpiry ? "" : "Enter your permit end date for an exact date."}`.trim(),
        fr: `La fenêtre ouvre 4 mois avant l'expiration (${fmt(expiry)}) et ferme 2 mois avant ; en retard, +180 €. Coût ${fee.fr}. ${p.permitExpiry ? "" : "Indiquez la date de fin de votre titre pour une date exacte."}`.trim(),
      },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/R57629",
      documents: isStudent
        ? [DOCS.passport, DOCS.currentPermit, DOCS.photo, DOCS.address, DOCS.enrolment, DOCS.transcripts, DOCS.resources]
        : [DOCS.passport, DOCS.currentPermit, DOCS.photo, DOCS.address, DOCS.contract],
    });
  }

  if (status === "aps") {
    const expiry = p.permitExpiry ? parse(p.permitExpiry) : addMonths(start, 12);
    add({
      id: "aps-change-status",
      due: fmt(addMonths(expiry, -3)),
      hardDeadline: fmt(expiry),
      urgent: true,
      title: { en: "Found a job? Apply for a change of status before your card ends", fr: "Un emploi ? Demandez un changement de statut avant la fin de votre titre" },
      detail: {
        en: `Your job-search card lasts 1 year and can't be renewed (ends ${fmt(expiry)}). A job linked to your studies paying more than about 2,846 € gross/month can lead to a salarié or talent card; a company project to an entrepreneur card.`,
        fr: `Votre titre recherche d'emploi dure 1 an et n'est pas renouvelable (fin le ${fmt(expiry)}). Un emploi lié à vos études payé plus d'environ 2 846 € brut/mois permet un titre salarié ou talent ; un projet d'entreprise, un titre entrepreneur.`,
      },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/F17319",
      documents: [DOCS.passport, DOCS.currentPermit, DOCS.diploma, DOCS.contract, DOCS.address, DOCS.photo],
    });
  }

  // --- Student-only -----------------------------------------------------------
  if (isStudent) {
    add({
      id: "cvec",
      due: fmt(addDays(start, 7)),
      title: p.crousScholarship
        ? { en: "Get your CVEC exemption certificate (scholarship holder)", fr: "Obtenir votre attestation d'exonération CVEC (boursier)" }
        : { en: "Pay the CVEC (about 105 €) and download the certificate", fr: "Payer la CVEC (environ 105 €) et télécharger l'attestation" },
      detail: {
        en: "Only on messervices.etudiant.gouv.fr. Usually required to finish enrolment. Once per academic year.",
        fr: "Uniquement sur messervices.etudiant.gouv.fr. Généralement obligatoire pour l'inscription. Une fois par année universitaire.",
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
        : {
            en: "No work permit needed once your visa is validated; your employer declares you to the préfecture 2 days before. Keep payslips.",
            fr: "Pas d'autorisation une fois le visa validé ; l'employeur vous déclare à la préfecture 2 jours avant. Gardez vos fiches de paie.",
          },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2713",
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
    return [
      "BEGIN:VEVENT",
      `UID:${t.id}-${date.replace(/-/g, "")}@survival-copilot`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${date.replace(/-/g, "")}`,
      `DTEND;VALUE=DATE:${nextDay(date).replace(/-/g, "")}`,
      `SUMMARY:${esc("🧭 " + t.title[lang])}`,
      `DESCRIPTION:${esc(t.detail[lang] + extra + "\n" + t.link)}`,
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
