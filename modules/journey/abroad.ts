// Before-departure steps for students coming from any country except Ghana (Ghana: predeparture.ts).
// The country where the student lives decides the route (countries.ts); EU, EEA and Swiss citizens
// have their own. Every fact comes from docs/research/PRE_DEPARTURE_ALL_COUNTRIES.md and countries.ts.
// Where a fact isn't known, the step says to check the official page. Deterministic: no AI call.
import { comingSoon, type About } from "./about.ts";
import type { Doc, Profile, Task } from "./timeline.ts";
import { COUNTRIES_CHECKED, EEF_LIST, LOCAL, VISA_NOTES, routeFor, siteFor } from "./countries.ts";
import { EU_EEA_CH, countryNames } from "./countryNames.ts";
import { after, before, intake2027, join } from "./departure.ts";
import { hasPreDeparture } from "./predeparture.ts";

type L = { en: string; fr: string };

/** ghana: predeparture.ts. eef / direct / unclear: by country of residence. eu: EU, EEA and Swiss citizens. */
export type AbroadRoute = "ghana" | "eef" | "direct" | "unclear" | "eu";

/** The route for a student coming to France, or undefined when they are in France or haven't said where they live. */
export function abroadRoute(p: Profile, a: About): AbroadRoute | undefined {
  if (!comingSoon(a)) return undefined;
  if (p.nationality === "eu") return "eu";
  if (hasPreDeparture(p, a)) return "ghana";
  return routeFor(a.residenceCountry);
}

/** True when this student gets the steps below (every route but Ghana's). */
export const hasAbroad = (p: Profile, a: About) => {
  const r = abroadRoute(p, a);
  return !!r && r !== "ghana";
};

/** Coming soon, not an EU citizen, and no country saved: the app asks where they live (BeforeLeaving). */
export const needsCountry = (p: Profile, a: About) => comingSoon(a) && !abroadRoute(p, a);

const SRC = {
  direct: "https://www.campusfrance.org/en/application-non-EU-student-living-outside-EU-without-etudes-en-France-procedure",
  funds: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2231",
  housing: "https://www.etudiant.gouv.fr/en/accommodation-193",
  visa: "https://france-visas.gouv.fr/en/web/france-visas/etudiant",
  health: "https://www.etudiant.gouv.fr/fr/la-securite-sociale-pour-les-etudiants-internationaux-217",
};

const doc = (id: string, en: string, fr: string): Doc => ({ id, label: { en, fr } });
export const ABROAD_DOCS = {
  passport: doc("ab-passport", "Passport (original + copy)", "Passeport (original + copie)"),
  photos: doc("ab-photos", "ID photos", "Photos d'identité"),
  degree: doc("ab-degree", "Last degree obtained (original + copy)", "Dernier diplôme obtenu (original + copie)"),
  transcript: doc("ab-transcript", "Transcripts (original + copy)", "Relevés de notes (original + copie)"),
  admission: doc("ab-admission", "Admission or acceptance letter", "Lettre d'admission ou d'acceptation"),
  eef: doc("ab-eef-confirmation", "Études en France confirmation", "Confirmation Études en France"),
  funds: doc("ab-funds-proof", "Proof of money for your stay (or scholarship certificate)", "Justificatif de ressources (ou attestation de bourse)"),
  stay: doc("ab-housing-proof", "Proof of housing for your first 3 months", "Justificatif d'hébergement pour les 3 premiers mois"),
  form: doc("ab-form", "France-Visas form and receipt", "Formulaire France-Visas et reçu"),
};

/** Stage of each step. ab-exchange-place is in "apply" so it comes before the Études en France file it leads to. */
export const ABROAD_STAGES: Record<string, "apply" | "admission" | "visa" | "pre-departure"> = {
  "ab-exchange-place": "apply",
  "ab-eef-file": "apply",
  "ab-eef-exchange": "apply",
  "ab-eef-fee": "apply",
  "ab-eef-interview": "apply",
  "ab-direct-apply": "apply",
  "ab-unclear-ask": "apply",
  "ab-eu-apply": "apply",
  "ab-accept-offer": "admission",
  "ab-direct-admission": "admission",
  "ab-funds": "visa",
  "ab-first-housing": "visa",
  "ab-visa-apply": "visa",
  "ab-visa-appointment": "visa",
  "ab-eu-health-card": "pre-departure",
};

/** Replaces {country} with the country's name in each language. */
const named = (x: L, country: L): L => ({ en: x.en.replaceAll("{country}", country.en), fr: x.fr.replaceAll("{country}", country.fr) });

export function buildAbroad(p: Profile, a: About): Task[] {
  const route = abroadRoute(p, a);
  if (!route || route === "ghana") return [];
  const code = a.residenceCountry;
  const country: L = code ? countryNames(code) : { en: "your country", fr: "votre pays" };
  const local = code ? LOCAL[code] : undefined;
  const site = (code && siteFor(code)) || EEF_LIST;
  const arrival = p.arrivalDate;
  const exchange = a.pathway === "exchange";
  const fixed = intake2027(arrival);
  const otherIntake = fixed ? undefined : {
    en: "These dates are estimates from your arrival date. Check the calendar for your intake on the official page.",
    fr: "Ces dates sont estimées à partir de votre date d'arrivée. Vérifiez le calendrier de votre rentrée sur la page officielle.",
  };

  const tasks: Task[] = [];
  const add = (t: Omit<Task, "dependencies" | "documents" | "checked"> & Partial<Pick<Task, "dependencies" | "documents">>) =>
    // strictDue: a missed date before departure can cost the trip, so it never turns into "When you can".
    tasks.push({ dependencies: [], documents: [], checked: COUNTRIES_CHECKED, strictDue: true, ...t, title: named(t.title, country), detail: named(t.detail, country), confirm: t.confirm && named(t.confirm, country) });

  const exchangePlace = () => add({
    id: "ab-exchange-place",
    due: before(arrival, 180),
    title: { en: "Get your exchange place through your home university", fr: "Obtenir votre place en échange par votre université d'origine" },
    detail: {
      en: "You don't apply to the French school yourself. Your international office nominates you, then the French school sends an acceptance letter. Ask for the letter with your start and end dates: you need it for the next steps.",
      fr: "Vous ne candidatez pas vous-même auprès de l'école française. Votre service des relations internationales vous propose, puis l'école française envoie une lettre d'acceptation. Demandez une lettre avec vos dates de début et de fin : elle sert pour les étapes suivantes.",
    },
    link: site,
    documents: [ABROAD_DOCS.admission],
  });

  // --- Apply and admission --------------------------------------------------------------
  let admitted: string[] = [];
  if (route === "eef") {
    const page = local?.url ?? site;
    const feeKnown = local && !local.fee.en.startsWith("not given");
    const fee = (id: string, due: string, dependsOn: string) => add({
      id, due, link: page, dependencies: [dependsOn],
      title: { en: "Pay the Études en France fee", fr: "Payer les frais Études en France" },
      detail: join(
        feeKnown
          ? { en: `The fee on Campus France's page for {country} is ${local.fee.en}.`, fr: `Frais indiqués sur la page Campus France ({country}) : ${local.fee.fr}.` }
          : { en: "The fee is different in each country: see your Campus France page.", fr: "Les frais sont différents selon le pays : voyez votre page Campus France." },
        { en: "Pay only when Campus France asks you to, and only the way its page says. Some scholarship holders don't pay.", fr: "Payez seulement quand Campus France vous le demande, et seulement de la façon indiquée sur sa page. Certains boursiers ne paient pas." },
      )!,
      confirm: join({ en: "Fees change: check the page before you pay.", fr: "Les frais changent : vérifiez la page avant de payer." }, exchange ? undefined : otherIntake),
    });
    const interview = (due: string) => add({
      id: "ab-eef-interview", due, link: page, dependencies: ["ab-eef-fee"],
      title: { en: "Attend your Campus France interview, if you're called", fr: "Passer votre entretien Campus France, si vous êtes convoqué·e" },
      detail: join(
        exchange
          ? { en: "Many students have an interview about their studies and plans; some countries don't interview exchange students. Campus France sends you the date. If you aren't called, mark this step as not applicable.", fr: "Beaucoup d'étudiants passent un entretien sur leurs études et leur projet ; certains pays n'en font pas passer aux étudiants en échange. Campus France vous envoie la date. Si vous n'êtes pas convoqué·e, marquez cette étape comme non applicable." }
          : { en: "Many students have an interview about their studies and plans. Campus France sends you the date. If you aren't called, mark this step as not applicable.", fr: "Beaucoup d'étudiants passent un entretien sur leurs études et leur projet. Campus France vous envoie la date. Si vous n'êtes pas convoqué·e, marquez cette étape comme non applicable." },
        local?.note,
      )!,
      confirm: exchange ? undefined : otherIntake,
    });

    if (!exchange) {
      const file = fixed ? (local?.until ?? "2026-12-15") : before(arrival, 260);
      add({
        id: "ab-eef-file", due: file, link: page,
        title: { en: "Create your Études en France file", fr: "Créer votre dossier Études en France" },
        detail: {
          en: "Students living in {country} apply on the Études en France platform: create an account, choose your programmes, upload your documents, then submit the file for Campus France to check. Already have an admission letter? Choose \"I am accepted\" on the platform instead, and mark the \"Accept one offer\" step as not applicable.",
          fr: "Votre pays de résidence ({country}) fait partie de la procédure Études en France : les étudiants qui y habitent candidatent sur la plateforme Études en France : créez un compte, choisissez vos formations, déposez vos documents, puis soumettez le dossier à Campus France. Vous avez déjà une lettre d'admission ? Choisissez plutôt « Je suis accepté·e » sur la plateforme, et marquez l'étape « Accepter une offre » comme non applicable.",
        },
        documents: [ABROAD_DOCS.passport, ABROAD_DOCS.degree, ABROAD_DOCS.transcript],
        confirm: fixed
          ? { en: "2027 intake: first-year applications closed on 15 December 2026 in most countries. Some countries accept other levels until the end of January. Check the calendar for {country} now.", fr: "Rentrée 2027 : les candidatures en 1re année ont fermé le 15 décembre 2026 dans la plupart des pays. Certains pays acceptent les autres niveaux jusqu'à fin janvier. Vérifiez dès maintenant le calendrier de Campus France ({country})." }
          : otherIntake,
      });
      fee("ab-eef-fee", after(file, 10), "ab-eef-file");
      interview(fixed ? "2027-03-15" : before(arrival, 170));
      add({
        id: "ab-accept-offer",
        due: fixed ? "2027-05-31" : before(arrival, 93),
        link: page,
        dependencies: ["ab-eef-interview"],
        title: { en: "Accept one offer", fr: "Accepter une offre" },
        detail: fixed
          ? { en: "For 2027, first-year applicants must reply by 31 May 2027: no reply counts as a refusal. For other levels, check the date on the platform.", fr: "Pour 2027, les candidats en 1re année doivent répondre avant le 31 mai 2027 : sans réponse, c'est un refus. Pour les autres niveaux, vérifiez la date sur la plateforme." }
          : { en: "Reply on the platform by the date it gives: no reply counts as a refusal.", fr: "Répondez sur la plateforme avant la date indiquée : sans réponse, c'est un refus." },
        confirm: otherIntake,
      });
      admitted = ["ab-accept-offer"];
    } else {
      exchangePlace();
      add({
        id: "ab-eef-exchange", due: before(arrival, 120), link: page, dependencies: ["ab-exchange-place"],
        title: { en: "Register your exchange on Études en France", fr: "Enregistrer votre échange sur Études en France" },
        detail: {
          en: "Exchange students living in {country} also need an Études en France file before the visa, for stays of more than 3 months. Choose \"I am accepted\", then \"exchange programme\", and upload your acceptance letter. For 3 months or less the rules are different: ask Campus France.",
          fr: "Votre pays de résidence ({country}) fait partie de la procédure Études en France : les étudiants en échange qui y habitent ont aussi besoin d'un dossier Études en France avant le visa, pour un séjour de plus de 3 mois. Choisissez « Je suis accepté·e », puis « programme d'échange », et déposez votre lettre d'acceptation. Pour 3 mois ou moins, les règles sont différentes : demandez à Campus France.",
        },
        documents: [ABROAD_DOCS.passport, ABROAD_DOCS.admission],
        confirm: { en: "Button names and documents vary by country.", fr: "Le nom des boutons et les documents varient selon le pays." },
      });
      fee("ab-eef-fee", before(arrival, 115), "ab-eef-exchange");
      interview(before(arrival, 105));
      admitted = ["ab-eef-fee", "ab-eef-interview"];
    }
  } else if (route === "direct") {
    if (!exchange) {
      add({
        id: "ab-direct-apply",
        due: fixed ? "2027-02-28" : before(arrival, 260),
        link: SRC.direct,
        title: { en: "Apply to your French school", fr: "Candidater auprès de votre école française" },
        detail: fixed
          ? { en: "{country} isn't in the Études en France procedure. First year at a public university: a paper form (DAP) sent to the French embassy between 1 October and 15 December, so it is closed for 2027. Master's at a public university: monmaster.gouv.fr, February to March 2027. Other programmes: apply to the school directly.", fr: "Votre pays de résidence ({country}) ne fait pas partie de la procédure Études en France. 1re année dans une université publique : un formulaire papier (DAP) envoyé à l'ambassade de France entre le 1er octobre et le 15 décembre, donc fermé pour 2027. Master dans une université publique : monmaster.gouv.fr, de février à mars 2027. Autres formations : candidatez directement auprès de l'école." }
          : { en: "{country} isn't in the Études en France procedure. First year at a public university: a paper form (DAP) sent to the French embassy, usually between 1 October and 15 December. Master's at a public university: monmaster.gouv.fr. Other programmes: apply to the school directly. Check the new dates for your intake.", fr: "Votre pays de résidence ({country}) ne fait pas partie de la procédure Études en France. 1re année dans une université publique : un formulaire papier (DAP) envoyé à l'ambassade de France, en général entre le 1er octobre et le 15 décembre. Master dans une université publique : monmaster.gouv.fr. Autres formations : candidatez directement auprès de l'école. Vérifiez les nouvelles dates de votre rentrée." },
        documents: [ABROAD_DOCS.passport, ABROAD_DOCS.degree, ABROAD_DOCS.transcript],
        confirm: otherIntake,
      });
      add({
        id: "ab-direct-admission",
        due: fixed ? "2027-05-31" : before(arrival, 93),
        link: SRC.direct,
        dependencies: ["ab-direct-apply"],
        title: { en: "Accept your offer and get your admission letter", fr: "Accepter votre offre et obtenir votre lettre d'admission" },
        detail: { en: "You need the admission letter for the visa. DAP applicants reply by 31 May.", fr: "La lettre d'admission est nécessaire pour le visa. Les candidats DAP répondent avant le 31 mai." },
        documents: [ABROAD_DOCS.admission],
        confirm: otherIntake,
      });
      admitted = ["ab-direct-admission"];
    } else {
      exchangePlace();
      admitted = ["ab-exchange-place"];
    }
  } else if (route === "unclear") {
    add({
      id: "ab-unclear-ask", due: before(arrival, 230), link: site,
      title: { en: "Ask Campus France which procedure applies to you", fr: "Demander à Campus France quelle procédure s'applique à vous" },
      detail: {
        en: "Official lists disagree about {country}. The Campus France list of December 2026 leaves it out, and the Ministry's 2027-2028 notice includes it. Write to Campus France before you pay anything.",
        fr: "Les listes officielles ne sont pas d'accord au sujet de votre pays de résidence ({country}). La liste de Campus France de décembre 2026 ne le cite pas, l'avis du ministère pour 2027-2028 le cite. Écrivez à Campus France avant de payer quoi que ce soit.",
      },
    });
    admitted = ["ab-unclear-ask"];
    if (exchange) {
      exchangePlace();
      admitted.push("ab-exchange-place");
    }
  } else if (route === "eu") {
    if (!exchange) {
      add({
        id: "ab-eu-apply",
        due: fixed ? "2027-03-11" : before(arrival, 180),
        link: EEF_LIST,
        title: { en: "Apply to your French school", fr: "Candidater auprès de votre école française" },
        detail: fixed
          ? { en: "EU, EEA and Swiss citizens need no visa and no Études en France file. First year: parcoursup.fr (for 2027: 18 January to 11 March). Master's: monmaster.gouv.fr. Other programmes: apply to the school directly.", fr: "Les citoyens de l'UE, de l'EEE et de Suisse n'ont besoin ni de visa ni de dossier Études en France. 1re année : parcoursup.fr (pour 2027 : du 18 janvier au 11 mars). Master : monmaster.gouv.fr. Autres formations : candidatez directement auprès de l'école." }
          : { en: "EU, EEA and Swiss citizens need no visa and no Études en France file. First year: parcoursup.fr. Master's: monmaster.gouv.fr. Other programmes: apply to the school directly. Check the dates for your intake.", fr: "Les citoyens de l'UE, de l'EEE et de Suisse n'ont besoin ni de visa ni de dossier Études en France. 1re année : parcoursup.fr. Master : monmaster.gouv.fr. Autres formations : candidatez directement auprès de l'école. Vérifiez les dates de votre rentrée." },
        confirm: otherIntake,
      });
    } else exchangePlace();
    add({
      id: "ab-eu-health-card", due: before(arrival, 30), link: SRC.health,
      title: { en: "Get your European Health Insurance Card", fr: "Obtenir votre carte européenne d'assurance maladie" },
      detail: {
        en: "If you're insured in an EU or EEA country or Switzerland, ask your insurer for a card valid for the whole year. With it, you don't register for French health insurance.",
        fr: "Si vous êtes assuré·e dans un pays de l'UE, de l'EEE ou en Suisse, demandez à votre assurance une carte valable toute l'année. Avec elle, vous n'avez pas à vous inscrire à l'Assurance Maladie française.",
      },
    });
    return tasks.sort((x, y) => x.due.localeCompare(y.due));
  }

  // --- Visa: eef, direct and unclear ------------------------------------------------------------
  add({
    id: "ab-funds", due: before(arrival, 75), link: SRC.funds,
    title: { en: "Prepare proof of money for your stay", fr: "Préparer un justificatif de ressources pour votre séjour" },
    detail: {
      en: "Since 1 December 2026, a student visa needs at least 891.80\u00a0€ a month, or a scholarship certificate. Which proofs are accepted depends on the country.",
      fr: "Depuis le 1er décembre 2026, un visa étudiant demande au moins 891,80\u00a0€ par mois, ou une attestation de bourse. Les justificatifs acceptés dépendent du pays.",
    },
    documents: [ABROAD_DOCS.funds],
    confirm: { en: "The amount goes up regularly: check it, and the accepted proofs, before you apply.", fr: "Le montant augmente régulièrement : vérifiez-le, ainsi que les justificatifs acceptés, avant la demande." },
  });
  add({
    id: "ab-first-housing", due: before(arrival, 75), link: SRC.housing,
    title: { en: "Find housing for your first 3 months", fr: "Trouver un logement pour vos 3 premiers mois" },
    detail: {
      en: "The visa form asks where you'll stay for your first 3 months. Ask your school's housing office first (exchange students: ask the host school), then look at Crous and Lokaviz. Never pay before you have a signed contract; use the Scam Checker on any listing.",
      fr: "Le formulaire de visa demande où vous logerez les 3 premiers mois. Demandez d'abord au service logement de votre école (en échange : à l'école d'accueil), puis regardez le Crous et Lokaviz. Ne payez jamais avant d'avoir un contrat signé ; passez toute annonce au vérificateur d'arnaque.",
    },
    documents: [ABROAD_DOCS.stay],
  });
  const visaFee: L | undefined = route === "eef"
    ? { en: "Visa fee: about 50\u00a0€.", fr: "Frais de visa : environ 50\u00a0€." }
    : route === "direct" ? { en: "Visa fee: about 99\u00a0€.", fr: "Frais de visa : environ 99\u00a0€." } : undefined;
  add({
    id: "ab-visa-apply", due: before(arrival, 60), link: SRC.visa,
    dependencies: ["ab-funds", "ab-first-housing", ...admitted],
    title: { en: "Fill in the France-Visas form and book your appointment", fr: "Remplir le formulaire France-Visas et prendre rendez-vous" },
    detail: join(
      { en: "For more than 3 months in France you need a long-stay student visa. Start on france-visas.gouv.fr. You can apply from 3 months before you leave; aim for at least 2 months before.", fr: "Pour plus de 3 mois en France, il faut un visa long séjour étudiant. Commencez sur france-visas.gouv.fr. Vous pouvez déposer la demande dès 3 mois avant le départ ; visez au moins 2 mois avant." },
      visaFee,
      { en: "Apply from the country where you live. Citizens of Andorra, Monaco, San Marino and the Vatican don't need a long-stay visa.", fr: "Faites la demande depuis le pays où vous habitez. Les citoyens d'Andorre, de Monaco, de Saint-Marin et du Vatican n'ont pas besoin de visa long séjour." },
      route === "direct" && exchange ? { en: "{country} isn't in the Études en France procedure, so you go straight to the visa. If France-Visas asks for an Études en France number, leave it blank.", fr: "Votre pays de résidence ({country}) ne fait pas partie de la procédure Études en France : vous passez directement au visa. Si France-Visas demande un numéro Études en France, laissez le champ vide." } : undefined,
      code ? VISA_NOTES[code] : undefined,
    )!,
    documents: [ABROAD_DOCS.form],
    confirm: join(
      { en: "France-Visas calls the fees indicative: check them there before you pay.", fr: "France-Visas présente les frais comme indicatifs : vérifiez-les avant de payer." },
      code && EU_EEA_CH.includes(code) ? { en: "If you already study in {country} with a student permit, ask your host school whether EU mobility rules apply.", fr: "Si vous étudiez déjà dans votre pays de résidence ({country}) avec un titre de séjour étudiant, demandez à votre école d'accueil si les règles de mobilité européenne s'appliquent." } : undefined,
    ),
  });
  add({
    id: "ab-visa-appointment", due: before(arrival, 50), link: SRC.visa, dependencies: ["ab-visa-apply"],
    title: { en: "Go to your visa appointment", fr: "Aller à votre rendez-vous visa" },
    detail: {
      en: "Bring originals and copies of everything on the list France-Visas gives you. The documents below are the usual ones; France-Visas gives the exact list. Don't buy a ticket you can't change before you have the visa.",
      fr: "Apportez les originaux et copies de tout ce qui figure sur la liste de France-Visas. Les documents ci-dessous sont les plus courants ; France-Visas donne la liste exacte. N'achetez pas de billet non modifiable avant d'avoir le visa.",
    },
    documents: [
      ABROAD_DOCS.passport, ABROAD_DOCS.photos, ABROAD_DOCS.degree, ABROAD_DOCS.transcript, ABROAD_DOCS.admission,
      ...(route === "eef" ? [ABROAD_DOCS.eef] : []), ABROAD_DOCS.funds, ABROAD_DOCS.stay, ABROAD_DOCS.form,
    ],
  });

  return tasks.sort((x, y) => x.due.localeCompare(y.due));
}

/** One line saying which route applies and why: "You live in Kenya: you go through Études en France." */
export function routeLine(p: Profile, a: About): L | undefined {
  const route = abroadRoute(p, a);
  if (!route) return undefined;
  if (route === "eu") return { en: "You're an EU, EEA or Swiss citizen: no visa and no Études en France.", fr: "Vous êtes citoyen·ne de l'UE, de l'EEE ou de Suisse : ni visa, ni Études en France." };
  const c = a.residenceCountry ? countryNames(a.residenceCountry) : { en: "Ghana", fr: "Ghana" };
  const line: L = {
    ghana: { en: "You live in {country}: you go through Études en France.", fr: "Pays de résidence : {country}. Vous passez par Études en France." },
    eef: { en: "You live in {country}: you go through Études en France.", fr: "Pays de résidence : {country}. Vous passez par Études en France." },
    direct: { en: "You live in {country}: you apply to schools directly, without Études en France.", fr: "Pays de résidence : {country}. Vous candidatez directement auprès des écoles, sans Études en France." },
    unclear: { en: "You live in {country}: official lists disagree, so ask Campus France first.", fr: "Pays de résidence : {country}. Les listes officielles ne sont pas d'accord : demandez d'abord à Campus France." },
  }[route];
  return named(line, c);
}
