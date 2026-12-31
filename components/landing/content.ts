// Landing-page copy, in English and French. Every figure below comes from knowledge/*.md
// (last_checked 2026-12-08). Don't add a number here unless it's in the knowledge base first.
// tests/i18n.test.ts checks that both languages have exactly the same keys and items.
import type { Lang } from "@/lib/i18n";

export const OFFICIAL_SOURCES = [
  { label: "service-public.fr", href: "https://www.service-public.gouv.fr" },
  { label: "caf.fr", href: "https://www.caf.fr" },
  { label: "ameli.fr", href: "https://etudiant-etranger.ameli.fr" },
  { label: "etudiant.gouv.fr", href: "https://www.etudiant.gouv.fr" },
  { label: "France-Visas", href: "https://france-visas.gouv.fr" },
];

/** `task` is a checklist task id from modules/journey/timeline.ts; the card links to /timeline?task=<id>. */
const STEP_TASKS = ["visa-validation", "cvec", "bank", "caf", "health"] as const;

/** Where each stat's figure comes from (same in both languages). */
const STAT_SOURCES = [
  "https://www.etudiant.gouv.fr/cvec/",
  "https://www.service-public.gouv.fr/particuliers/vosdroits/F2231",
  "https://www.service-public.gouv.fr/particuliers/vosdroits/F2231",
  "https://www.caf.fr/sites/default/files/medias/061/logement/TutoALE_LogementHorsCrous_FR_2025.pdf",
];
// TODO: the maximum student CAF housing-aid amount isn't in knowledge/50-caf.md yet.
// Add it there (with its caf.fr source) before showing an "Up to … €" figure. Never guess it.

type Card = { title: string; slogan: string; text: string };
// after: one short line under the first slide's text (the app goes on after the first 90 days).
type Slide = { label: string; eyebrow: string; title: [string, string]; sub: string; after?: string; cta: string };
type Story = { title: string; text: string; cta: string };

/**
 * The hero's four slides, in order, with the photo that fills the hero behind the text. `photo` is
 * a slot in data/photos.ts (pictures only, no video). The first slide's second button keeps today's
 * "Ask a question"; the others link to their tool. tests/landing.test.ts checks the files exist.
 */
export const HERO_SLIDES: readonly HeroSlide[] = [
  { id: "start", photo: "hero", href: "/ask" },
  { id: "food", photo: "market", href: "/resources?c=african,world,budget" },
  { id: "scam", photo: "street", href: "/scam" },
  // The student's face is on the right: on phones, where the text covers the whole photo, show only the wall.
  { id: "ask", photo: "ask", phonePosition: "15% 50%", extraDark: true, href: "/ask" },
];
type HeroSlide = {
  id: string;
  /** A slot in data/photos.ts. The photo's own `position` is used from md up. */
  photo: string;
  /** object-position below md, when the photo's own one would put a face behind the text. */
  phonePosition?: string;
  /** A very bright photo: an extra dark layer under the shared one. */
  extraDark?: boolean;
  href: string;
};
export const SLIDE_SECONDS = 7;

/**
 * The status card's clips (landscape 1280x800, 16:10, no sound), one entry per story. To swap in a
 * student's video later, change `src`, `poster` and `seconds` here and the story's text in
 * `stories.items` below (both languages). `seconds` is the clip's length, for the fallback only.
 */
export const STORIES = [
  { id: "questions", src: "/media/questions-wide.mp4", poster: "/media/questions-wide-poster.jpg", seconds: 6.6, href: "/start" },
  { id: "steps", src: "/media/steps-wide.mp4", poster: "/media/steps-wide-poster.jpg", seconds: 8.2, href: "/start" },
  { id: "scam", src: "/media/scam-wide.mp4", poster: "/media/scam-wide-poster.jpg", seconds: 8.6, href: "/scam" },
  { id: "food", src: "/media/food-wide.mp4", poster: "/media/food-wide-poster.jpg", seconds: 4.4, href: "/resources?c=food" },
] as const;
/** A clip that can't load or play shows its poster for this long instead. */
export const STORY_FALLBACK_SECONDS = 6;

const COPY = {
  en: {
    hero: {
      ctaChecklist: "Build my checklist",
      region: "Highlights",
      slideOf: (n: number, total: number, label: string) => `${n} of ${total}: ${label}`,
      pause: "Pause the highlights",
      play: "Play the highlights",
      aiEdited: "AI-edited photo",
      // Only facts already on this page, in knowledge/ or in data/resources.ts. The market photo is a
      // stock photo: never name Lille or Roubaix here.
      slides: [
        {
          label: "First 90 days",
          eyebrow: "For international students in France",
          title: ["Survive France.", "Your first 90 days."],
          sub: "Visa, CAF, bank, housing. Step by step, with official sources.",
          after: "The first 90 days are just the start. The app helps after that too.",
          cta: "Ask a question",
        },
        {
          label: "Food and shops",
          eyebrow: "On a student budget",
          title: ["Eat for less.", "Shop like home."],
          sub: "€1 meals in every Crous restaurant, free food parcels and student groceries. African groceries and markets, on a map.",
          cta: "Find food and shops",
        },
        {
          label: "Scam Checker",
          eyebrow: "Before you pay a deposit",
          title: ["Fake landlord?", "Check first."],
          sub: "Add a screenshot or paste the landlord's message to see the red flags. No visit, no money.",
          cta: "Check a listing",
        },
        {
          label: "Ask a question",
          eyebrow: "English or français",
          title: ["Ask anything.", "Get the source."],
          sub: "Describe your situation in your own words. Every answer ends with the official links it relies on.",
          cta: "Ask a question",
        },
      ] as Slide[],
    },
    stories: {
      region: "How the app works",
      storyOf: (n: number, total: number, title: string) => `${n} of ${total}: ${title}`,
      pause: "Pause the clips",
      play: "Play the clips",
      clipNote: "No sound.",
      items: [
        { title: "Tell us your situation", text: "Answer a few short questions about your visa, your city and your housing.", cta: "Build my checklist" },
        { title: "Get your steps, with the real deadlines", text: "Visa, CVEC, bank, CAF and health cover, in the right order. Each step has its deadline and the official link.", cta: "Build my checklist" },
        { title: "Check a flat before you pay", text: "Add a screenshot or paste a landlord's message and see the red flags. Never pay before you sign the lease and see the place.", cta: "Check a listing" },
        { title: "Find cheap food and African shops", text: "€1 meals in every Crous restaurant, free food parcels and student groceries. African groceries and markets, on a map.", cta: "See food and shops" },
      ] as Story[],
    },
    trust: { label: "Every answer cites", aria: "Official sources we cite" },
    steps: {
      kicker: "Your first month",
      title: ["The 5 steps", "that matter"],
      step: "Step",
      open: "Open in my checklist",
      items: [
        { title: "Validate your VLS-TS", slogan: "Paperwork decides your first month.", text: "Validate online on ANEF within 3 months of arrival. The 100 € tax is paid online, and your right to work starts here." },
        { title: "Pay the CVEC", slogan: "Get your CVEC certificate before you enrol.", text: "€105 for 2026-2027. Pay on cvec.etudiant.gouv.fr, or in cash at a post office. Crous scholarship holders pay nothing but still need the certificate. BTS and exchange students usually don't need it." },
        { title: "Open a bank account", slogan: "Your RIB unlocks everything.", text: "CAF, rent, salary and health refunds all need an IBAN. Refused by a bank? The droit au compte is free." },
        { title: "Apply to CAF", slogan: "Apply the week you move in.", text: "Months before you apply are never paid. Have your lease, validated visa and RIB ready." },
        { title: "Get health cover", slogan: "Free, mandatory, do it now.", text: "Non-EU students register on etudiant-etranger.ameli.fr as soon as they're enrolled. Processing can take weeks." },
      ] as Card[],
    },
    numbers: {
      kicker: "Know the numbers",
      title: "Dates and fees",
      source: "Source",
      checked: (date: string) => `Figures checked on ${date}. Amounts can change: the source link is the final word.`,
      checkedDate: "8 Dec 2026",
      items: [
        { label: "CVEC", figure: "≈105 €", context: "per academic year, indexed each year." },
        { label: "VLS-TS deadline", figure: "3 months", context: "after arrival to validate online. Aim for week one." },
        { label: "Visa validation tax", figure: "100 €", context: "paid online during validation, on official sites only." },
        { label: "CAF housing aid", figure: "1–2 months", context: "until the first payment. Months before you apply aren't paid." },
      ],
    },
    // Photo cards. Only facts from data/resources.ts. No place names: a card's photo may be a stock photo
    // taken elsewhere (data/photos.ts), and must never read as Lille or Roubaix.
    life: {
      kicker: "Around you",
      title: ["Real life", "here."],
      cards: {
        food: { title: "Eat for less", text: "€1 meals in every Crous restaurant, free food parcels and student groceries." },
        market: { title: "African & budget shops", text: "African groceries and open-air markets with cheap fruit and vegetables." },
        papers: { title: "Your papers, in order", text: "Residence permits are filed online on ANEF, housing aid on caf.fr. One step at a time." },
      },
    },
    scams: {
      kicker: "Protect your money",
      title: ["3 scams", "to avoid"],
      cta: "Check a listing",
      items: [
        { title: "Fake landlords", slogan: "No visit, no money.", text: "“I'm abroad, I'll post you the keys after you pay.” Never pay before you sign the lease and see the place, in person or by live video." },
        { title: "Deposit before viewing", slogan: "Western Union? Walk away.", text: "Deposits by Western Union, MoneyGram, crypto or gift cards before a visit are a classic trap. The legal deposit is max 1 month's rent (2 if furnished)." },
        { title: "Fake “préfecture” agents", slogan: "Officials never ask for codes.", text: "Visa validation and renewals happen online on ANEF. Sites charging 150–300 € “assistance” fees, or callers asking for card codes, aren't the administration." },
      ] as Card[],
    },
    ask: {
      kicker: "English or français",
      title: ["Ask anything.", "Get the source."],
      text: "Describe your situation in your own words. Every answer ends with the official links it relies on, and says so when it isn't sure.",
      cta: "Ask a question",
      privacy: "Don't share passport numbers or bank details in your questions.",
      examples: [
        "My titre de séjour expires in 6 weeks. What do I do?",
        "I just arrived. How do I validate my VLS-TS visa?",
        "Can I work as a student? How many hours?",
      ],
    },
    closing: {
      title: ["You're not", "alone here."],
      text: "Every new student in France faces the same paperwork. Take it one step at a time.",
      ctaChecklist: "Start my checklist",
      ctaAsk: "Ask a question",
    },
  },
  fr: {
    hero: {
      ctaChecklist: "Créer ma checklist",
      region: "À la une",
      slideOf: (n: number, total: number, label: string) => `${n} sur ${total} : ${label}`,
      pause: "Mettre en pause",
      play: "Relancer le défilement",
      aiEdited: "Photo modifiée par IA",
      slides: [
        {
          label: "90 premiers jours",
          eyebrow: "Pour les étudiants internationaux en France",
          title: ["Réussir en France.", "Vos 90 premiers jours."],
          sub: "Visa, CAF, banque, logement. Étape par étape, avec les sources officielles.",
          after: "Les 90 premiers jours ne sont qu'un début. L'appli vous aide aussi après.",
          cta: "Poser une question",
        },
        {
          label: "Manger et acheter",
          eyebrow: "Avec un budget étudiant",
          title: ["Manger moins cher.", "Comme à la maison."],
          sub: "Repas Crous à 1 €, colis alimentaires gratuits, épiceries étudiantes. Épiceries africaines et marchés, sur une carte.",
          cta: "Trouver où manger et acheter",
        },
        {
          label: "Détecteur d'arnaques",
          eyebrow: "Avant de verser un dépôt",
          title: ["Faux propriétaire ?", "Vérifiez d'abord."],
          sub: "Ajoutez une capture ou collez le message du propriétaire pour voir les signaux d'alerte. Pas de visite, pas d'argent.",
          cta: "Vérifier une annonce",
        },
        {
          label: "Poser une question",
          eyebrow: "Français ou English",
          title: ["Posez vos questions.", "Obtenez la source."],
          sub: "Décrivez votre situation avec vos mots. Chaque réponse se termine par les liens officiels utilisés.",
          cta: "Poser une question",
        },
      ] as Slide[],
    },
    stories: {
      region: "Comment fonctionne l'appli",
      storyOf: (n: number, total: number, title: string) => `${n} sur ${total} : ${title}`,
      pause: "Mettre les vidéos en pause",
      play: "Lire les vidéos",
      clipNote: "Vidéos en anglais, sans son.",
      items: [
        { title: "Décrivez votre situation", text: "Répondez à quelques questions sur votre visa, votre ville et votre logement.", cta: "Créer ma checklist" },
        { title: "Vos étapes, avec les vraies échéances", text: "Visa, CVEC, banque, CAF et santé, dans le bon ordre. Chaque étape a son échéance et le lien officiel.", cta: "Créer ma checklist" },
        { title: "Vérifiez un logement avant de payer", text: "Collez ou faites une capture du message d'un propriétaire et voyez les signaux d'alerte. Ne payez jamais avant d'avoir signé le bail et vu le logement.", cta: "Vérifier une annonce" },
        { title: "Manger pas cher, épiceries africaines", text: "Repas à 1 € dans tous les restaurants Crous, colis alimentaires gratuits et épiceries étudiantes. Épiceries africaines et marchés, sur une carte.", cta: "Voir où manger et acheter" },
      ] as Story[],
    },
    trust: { label: "Chaque réponse cite", aria: "Sources officielles citées" },
    steps: {
      kicker: "Votre premier mois",
      title: ["Les 5 étapes", "qui comptent"],
      step: "Étape",
      open: "Ouvrir dans ma checklist",
      items: [
        { title: "Valider votre VLS-TS", slogan: "Les papiers décident de votre premier mois.", text: "Validation en ligne sur l'ANEF dans les 3 mois après votre arrivée. La taxe de 100 € se paie en ligne, et votre droit de travailler commence ici." },
        { title: "Payer la CVEC", slogan: "Obtenez votre attestation CVEC avant de vous inscrire.", text: "105 € pour 2026-2027. Payez sur cvec.etudiant.gouv.fr, ou en espèces dans un bureau de poste. Les boursiers du Crous ne paient rien, mais il leur faut quand même l'attestation. Les étudiants en BTS ou en échange n'en ont en général pas besoin." },
        { title: "Ouvrir un compte bancaire", slogan: "Votre RIB débloque tout.", text: "CAF, loyer, salaire et remboursements santé demandent un IBAN. Refus d'une banque ? Le droit au compte est gratuit." },
        { title: "Demander la CAF", slogan: "Faites la demande dès votre emménagement.", text: "Les mois avant votre demande ne sont jamais payés. Préparez votre bail, votre visa validé et votre RIB." },
        { title: "Avoir une couverture santé", slogan: "Gratuit, obligatoire, faites-le maintenant.", text: "Les étudiants hors UE s'inscrivent sur etudiant-etranger.ameli.fr dès leur inscription à l'université. Le traitement peut prendre des semaines." },
      ] as Card[],
    },
    numbers: {
      kicker: "Les chiffres clés",
      title: "Dates et frais",
      source: "Source",
      checked: (date: string) => `Chiffres vérifiés le ${date}. Les montants peuvent changer : le lien source fait foi.`,
      checkedDate: "8 décembre 2026",
      items: [
        { label: "CVEC", figure: "≈105 €", context: "par année universitaire, indexée chaque année." },
        { label: "Délai VLS-TS", figure: "3 mois", context: "après l'arrivée pour valider en ligne. Visez la première semaine." },
        { label: "Taxe de validation du visa", figure: "100 €", context: "payée en ligne lors de la validation, uniquement sur les sites officiels." },
        { label: "Aide au logement CAF", figure: "1 à 2 mois", context: "avant le premier versement. Les mois avant la demande ne sont pas payés." },
      ],
    },
    life: {
      kicker: "Autour de vous",
      title: ["La vraie vie", "ici."],
      cards: {
        food: { title: "Manger moins cher", text: "Repas à 1 € dans tous les restaurants Crous, colis alimentaires gratuits et épiceries étudiantes." },
        market: { title: "Épiceries africaines et petits prix", text: "Épiceries africaines et marchés en plein air, fruits et légumes pas chers." },
        papers: { title: "Vos papiers, dans l'ordre", text: "Le titre de séjour se demande en ligne sur l'ANEF, l'aide au logement sur caf.fr. Une étape à la fois." },
      },
    },
    scams: {
      kicker: "Protégez votre argent",
      title: ["3 arnaques", "à éviter"],
      cta: "Vérifier une annonce",
      items: [
        { title: "Faux propriétaires", slogan: "Pas de visite, pas d'argent.", text: "« Je suis à l'étranger, je vous envoie les clés après le paiement. » Ne payez jamais avant d'avoir signé le bail et vu le logement, en personne ou en visite vidéo en direct." },
        { title: "Dépôt avant la visite", slogan: "Western Union ? Partez.", text: "Un dépôt par Western Union, MoneyGram, crypto ou carte cadeau avant une visite est un piège classique. Le dépôt de garantie légal est au maximum d'un mois de loyer (2 si meublé)." },
        { title: "Faux agents de « préfecture »", slogan: "L'administration ne demande jamais de codes.", text: "La validation du visa et les renouvellements se font en ligne sur l'ANEF. Les sites qui facturent 150 à 300 € d'« assistance », ou les appels qui demandent des codes de carte, ne sont pas l'administration." },
      ] as Card[],
    },
    ask: {
      kicker: "Français ou English",
      title: ["Posez vos questions.", "Obtenez la source."],
      text: "Décrivez votre situation avec vos mots. Chaque réponse se termine par les liens officiels utilisés, et le dit quand elle n'est pas sûre.",
      cta: "Poser une question",
      privacy: "Ne partagez pas vos numéros de passeport ou coordonnées bancaires dans vos questions.",
      examples: [
        "Mon titre de séjour expire dans 6 semaines. Que faire ?",
        "Je viens d'arriver, comment valider mon visa VLS-TS ?",
        "Puis-je travailler en tant qu'étudiant ? Combien d'heures ?",
      ],
    },
    closing: {
      title: ["Vous n'êtes pas", "seul·e ici."],
      text: "Chaque nouvel étudiant en France affronte les mêmes démarches. Avancez une étape à la fois.",
      ctaChecklist: "Commencer ma checklist",
      ctaAsk: "Poser une question",
    },
  },
};

export const LANDING: Record<Lang, (typeof COPY)["en"]> = COPY;
export { STEP_TASKS, STAT_SOURCES };
