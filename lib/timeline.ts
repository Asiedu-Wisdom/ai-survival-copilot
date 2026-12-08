// Deterministic personalised to-do list. No AI call, so it's free and predictable.

export type Housing = "crous" | "private" | "hosted" | "none";

export interface Profile {
  arrivalDate: string; // YYYY-MM-DD
  permitExpiry?: string; // YYYY-MM-DD, end date of the VLS-TS or current card
  euCitizen: boolean;
  algerian: boolean;
  housing: Housing;
  crousScholarship: boolean;
}

export interface Task {
  id: string;
  due: string; // YYYY-MM-DD
  hardDeadline?: string; // legal deadline, if different from the recommended date
  title: { en: string; fr: string };
  detail: { en: string; fr: string };
  link: string;
  urgent?: boolean;
}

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

export function buildTimeline(p: Profile): Task[] {
  const arrival = parse(p.arrivalDate);
  const nonEu = !p.euCitizen;
  const tasks: Task[] = [];

  if (p.housing === "none") {
    tasks.push({
      id: "housing",
      due: fmt(arrival),
      urgent: true,
      title: { en: "Secure a place to live (even temporary)", fr: "Trouver un logement (même temporaire)" },
      detail: {
        en: "An address unlocks the bank, CAF and the préfecture. Use CROUS, student platforms and Visale. Never pay before visiting and signing. No place tonight: call 115.",
        fr: "Une adresse débloque la banque, la CAF et la préfecture. Utilisez le CROUS, les plateformes étudiantes et Visale. Ne payez jamais avant d'avoir visité et signé. Sans abri ce soir : appelez le 115.",
      },
      link: "https://trouverunlogement.lescrous.fr",
    });
  }

  tasks.push({
    id: "phone",
    due: fmt(addDays(arrival, 3)),
    title: { en: "Get a French phone number", fr: "Obtenir un numéro français" },
    detail: {
      en: "A prepaid or no-contract SIM is enough. You'll need it for SMS codes on every official site.",
      fr: "Une carte SIM prépayée ou sans engagement suffit. Indispensable pour les codes SMS des sites officiels.",
    },
    link: "https://www.service-public.gouv.fr",
  });

  if (nonEu) {
    tasks.push({
      id: "visa-validation",
      due: fmt(addDays(arrival, 7)),
      hardDeadline: fmt(addMonths(arrival, 3)),
      urgent: true,
      title: { en: "Validate your VLS-TS visa online (100 € tax)", fr: "Valider votre visa VLS-TS en ligne (taxe 100 €)" },
      detail: {
        en: "Official ANEF site only. Legal deadline: 3 months after arrival. Keep the confirmation PDF.",
        fr: "Uniquement sur le site officiel ANEF. Délai légal : 3 mois après l'arrivée. Gardez le PDF de confirmation.",
      },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/R52684",
    });
  }

  tasks.push({
    id: "cvec",
    due: fmt(addDays(arrival, 7)),
    title: p.crousScholarship
      ? { en: "Get your CVEC exemption certificate (scholarship holder)", fr: "Obtenir votre attestation d'exonération CVEC (boursier)" }
      : { en: "Pay the CVEC (about 105 €) and download the certificate", fr: "Payer la CVEC (environ 105 €) et télécharger l'attestation" },
    detail: {
      en: "Only on messervices.etudiant.gouv.fr. Usually required to finish enrolment.",
      fr: "Uniquement sur messervices.etudiant.gouv.fr. Généralement obligatoire pour finaliser l'inscription.",
    },
    link: "https://www.messervices.etudiant.gouv.fr",
  });

  tasks.push(
    nonEu
      ? {
          id: "health",
          due: fmt(addDays(arrival, 14)),
          title: { en: "Register for health insurance (free)", fr: "S'inscrire à l'Assurance Maladie (gratuit)" },
          detail: {
            en: "On etudiant-etranger.ameli.fr once you have your enrolment certificate. Have your birth certificate ready.",
            fr: "Sur etudiant-etranger.ameli.fr dès que vous avez votre certificat de scolarité. Préparez votre acte de naissance.",
          },
          link: "https://etudiant-etranger.ameli.fr",
        }
      : {
          id: "health",
          due: fmt(addDays(arrival, 14)),
          title: { en: "Check your European Health Insurance Card (EHIC)", fr: "Vérifier votre carte européenne d'assurance maladie" },
          detail: {
            en: "It must be valid for the whole academic year. If not, request one at home or register on etudiant-etranger.ameli.fr.",
            fr: "Elle doit être valable toute l'année universitaire. Sinon, demandez-la dans votre pays ou inscrivez-vous sur etudiant-etranger.ameli.fr.",
          },
          link: "https://www.etudiant.gouv.fr/fr/la-securite-sociale-pour-les-etudiants-internationaux-217",
        },
  );

  tasks.push({
    id: "bank",
    due: fmt(addDays(arrival, 14)),
    title: { en: "Open a bank account (get a RIB)", fr: "Ouvrir un compte bancaire (obtenir un RIB)" },
    detail: {
      en: "Needed for CAF, rent and salary. Refused? Ask for a written refusal and use the free Banque de France 'droit au compte'.",
      fr: "Nécessaire pour la CAF, le loyer et le salaire. Refus ? Demandez un refus écrit et utilisez le « droit au compte » gratuit de la Banque de France.",
    },
    link: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2417",
  });

  if (p.housing === "crous" || p.housing === "private") {
    tasks.push({
      id: "caf",
      due: fmt(endOfMonth(addDays(arrival, 14))),
      title: { en: "Apply for CAF housing aid (APL/ALS)", fr: "Demander l'aide au logement CAF (APL/ALS)" },
      detail: {
        en: "Apply in the month you move in: aid isn't paid for months before you apply. Needs lease, validated visa and RIB.",
        fr: "Faites la demande le mois de votre emménagement : l'aide n'est pas versée pour les mois antérieurs. Bail, visa validé et RIB nécessaires.",
      },
      link: "https://www.caf.fr",
    });
  } else if (p.housing === "hosted") {
    tasks.push({
      id: "attestation-hebergement",
      due: fmt(addDays(arrival, 7)),
      title: { en: "Get an attestation d'hébergement from your host", fr: "Obtenir une attestation d'hébergement de votre hébergeur" },
      detail: {
        en: "Signed letter + host's ID + a recent utility bill in their name. Works as proof of address for most procedures.",
        fr: "Lettre signée + pièce d'identité de l'hébergeur + facture récente à son nom. Sert de justificatif de domicile.",
      },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2231",
    });
  }

  tasks.push(
    {
      id: "carte-vitale",
      due: fmt(addDays(arrival, 45)),
      title: { en: "Create your ameli account and order your carte Vitale", fr: "Créer votre compte ameli et commander votre carte Vitale" },
      detail: {
        en: "Once your social security number arrives. Then declare a médecin traitant (GP).",
        fr: "Dès réception de votre numéro de sécurité sociale. Puis déclarez un médecin traitant.",
      },
      link: "https://www.ameli.fr",
    },
    {
      id: "transport",
      due: fmt(addDays(arrival, 7)),
      title: { en: "Get a student transport pass (Ilévia in Lille/Roubaix)", fr: "Prendre un abonnement transport étudiant (Ilévia à Lille/Roubaix)" },
      detail: {
        en: "Under-26 and student prices are much cheaper. Check your city's network.",
        fr: "Les tarifs moins de 26 ans et étudiants sont bien moins chers. Vérifiez le réseau de votre ville.",
      },
      link: "https://www.ilevia.fr",
    },
  );

  if (nonEu) {
    const expiry = p.permitExpiry ? parse(p.permitExpiry) : addMonths(arrival, 12);
    tasks.push({
      id: "renewal",
      due: fmt(addMonths(expiry, -4)),
      hardDeadline: fmt(addMonths(expiry, -2)),
      urgent: true,
      title: { en: "Apply to renew your titre de séjour on ANEF", fr: "Demander le renouvellement de votre titre de séjour sur ANEF" },
      detail: {
        en: `Window opens 4 months before expiry (${fmt(expiry)}). Late after the 2-month mark costs an extra 180 €. Prepare transcripts, enrolment and proof of resources.`,
        fr: `La fenêtre ouvre 4 mois avant l'expiration (${fmt(expiry)}). Après 2 mois avant, pénalité de 180 €. Préparez relevés de notes, inscription et justificatifs de ressources.`,
      },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/R57629",
    });
    tasks.push({
      id: "work",
      due: fmt(addDays(arrival, 7)),
      title: p.algerian
        ? { en: "Before taking a job: get a work authorisation (Algerian agreement)", fr: "Avant de travailler : obtenir une autorisation de travail (accord franco-algérien)" }
        : { en: "Know your work limit: 964 hours/year", fr: "Connaître votre limite de travail : 964 h/an" },
      detail: p.algerian
        ? {
            en: "Algerian students follow different rules (50% limit, authorisation required).",
            fr: "Les étudiants algériens suivent des règles différentes (50 %, autorisation obligatoire).",
          }
        : {
            en: "No work permit needed once your visa is validated; your employer declares you to the préfecture 2 days before. Keep payslips.",
            fr: "Pas d'autorisation nécessaire une fois le visa validé ; l'employeur vous déclare à la préfecture 2 jours avant. Gardez vos fiches de paie.",
          },
      link: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2713",
    });
  }

  return tasks.sort((a, b) => a.due.localeCompare(b.due) || Number(!!b.urgent) - Number(!!a.urgent));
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
