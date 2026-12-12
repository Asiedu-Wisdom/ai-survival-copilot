// Landing-page copy. Every figure below comes from knowledge/*.md (last_checked 2026-12-08).
// Don't add a number here unless it's in the knowledge base first.

export const TOOLS = [
  { href: "/ask", label: "Ask a question" },
  { href: "/timeline", label: "My checklist" },
  { href: "/scam", label: "Scam Checker" },
  { href: "/resources", label: "Resources" },
];

export const OFFICIAL_SOURCES = [
  { label: "service-public.fr", href: "https://www.service-public.gouv.fr" },
  { label: "caf.fr", href: "https://www.caf.fr" },
  { label: "ameli.fr", href: "https://etudiant-etranger.ameli.fr" },
  { label: "etudiant.gouv.fr", href: "https://www.etudiant.gouv.fr" },
  { label: "France-Visas", href: "https://france-visas.gouv.fr" },
];

/** `task` is a checklist task id from lib/timeline.ts; the card links to /timeline?task=<id>. */
export const STEPS = [
  {
    task: "visa-validation",
    title: "Validate your VLS-TS",
    slogan: "Paperwork decides your first month.",
    text: "Validate online on ANEF within 3 months of arrival. The 100 € tax is paid online, and your right to work starts here.",
  },
  {
    task: "cvec",
    title: "Pay the CVEC",
    slogan: "No CVEC, no enrolment.",
    text: "About 105 € a year, paid only on messervices.etudiant.gouv.fr. Crous scholarship holders request a free exemption.",
  },
  {
    task: "bank",
    title: "Open a bank account",
    slogan: "Your RIB unlocks everything.",
    text: "CAF, rent, salary and health refunds all need an IBAN. Refused by a bank? The droit au compte is free.",
  },
  {
    task: "caf",
    title: "Apply to CAF",
    slogan: "Apply the week you move in.",
    text: "Months before you apply are never paid. Have your lease, validated visa and RIB ready.",
  },
  {
    task: "health",
    title: "Get health cover",
    slogan: "Free, mandatory, do it now.",
    text: "Non-EU students register on etudiant-etranger.ameli.fr as soon as they're enrolled. Processing can take weeks.",
  },
];

export const SCAMS = [
  {
    title: "Fake landlords",
    slogan: "No visit, no money.",
    text: "“I'm abroad, I'll post you the keys after you pay.” Never pay before you sign the lease and see the place, in person or by live video.",
  },
  {
    title: "Deposit before viewing",
    slogan: "Western Union? Walk away.",
    text: "Deposits by Western Union, MoneyGram, crypto or gift cards before a visit are a classic trap. The legal deposit is max 1 month's rent (2 if furnished).",
  },
  {
    title: "Fake “préfecture” agents",
    slogan: "Officials never ask for codes.",
    text: "Visa validation and renewals happen online on ANEF. Sites charging 150–300 € “assistance” fees, or callers asking for card codes, aren't the administration.",
  },
];

export const STATS = [
  {
    label: "CVEC",
    figure: "≈105 €",
    context: "per academic year, indexed each year.",
    source: "https://www.etudiant.gouv.fr/cvec/",
  },
  {
    label: "VLS-TS deadline",
    figure: "3 months",
    context: "after arrival to validate online. Aim for week one.",
    source: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2231",
  },
  {
    label: "Visa validation tax",
    figure: "100 €",
    context: "paid online during validation, on official sites only.",
    source: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2231",
  },
  // TODO: the maximum student CAF housing-aid amount isn't in knowledge/50-caf.md yet.
  // Add it there (with its caf.fr source) before showing an "Up to … €" figure. Never guess it.
  {
    label: "CAF housing aid",
    figure: "1–2 months",
    context: "until the first payment. Months before you apply aren't paid.",
    source: "https://www.caf.fr/sites/default/files/medias/061/logement/TutoALE_LogementHorsCrous_FR_2025.pdf",
  },
];

export const FIGURES_CHECKED = "8 Dec 2026";

export const ASK_EXAMPLES = [
  "My titre de séjour expires in 6 weeks. What do I do?",
  "Je viens d'arriver, comment valider mon visa VLS-TS ?",
  "Can I work as a student? How many hours?",
];
