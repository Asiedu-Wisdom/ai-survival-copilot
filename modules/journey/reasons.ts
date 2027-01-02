// "Why you see this task": the profile answer that made timeline.ts include it.
// Each reason mirrors the condition in buildTimeline; tests check every task has one.
import { STATUS_LABELS, type Profile } from "./timeline.ts";
import type { About } from "./about.ts";
import { countryNames } from "./countryNames.ts";

type L = { en: string; fr: string };

/** `a` names the country for the before-departure steps (abroad.ts); without it they still get a reason. */
export function whyShown(taskId: string, p: Profile, a: About = {}): L | null {
  const eu = p.nationality === "eu";
  const status = STATUS_LABELS[p.status];
  const c = a.residenceCountry ? countryNames(a.residenceCountry) : { en: "the country where you live", fr: "votre pays de résidence" };
  const lives = (en: string, fr: string): L => ({ en: en.replaceAll("{c}", c.en), fr: fr.replaceAll("{c}", c.fr) });
  switch (taskId) {
    case "housing":
      return { en: "You said you don't have a place to live yet.", fr: "Vous avez indiqué ne pas encore avoir de logement." };
    case "attestation-hebergement":
      return { en: "You said you're staying with a host.", fr: "Vous avez indiqué être hébergé(e) chez quelqu'un." };
    case "phone":
    case "transport":
      return { en: "You're new in France.", fr: "Vous venez d'arriver en France." };
    case "visa-validation":
      return { en: `Your situation: ${status.en}.`, fr: `Votre situation : ${status.fr}.` };
    case "residence-certificate":
      return {
        en: "You're an Algerian first-year student: the Franco-Algerian agreement applies instead of VLS-TS validation.",
        fr: "Vous êtes étudiant(e) algérien(ne) en 1re année : l'accord franco-algérien s'applique à la place de la validation du VLS-TS.",
      };
    case "renewal":
      return {
        en: `Your situation: ${status.en}. Your permit must be renewed before it ends.`,
        fr: `Votre situation : ${status.fr}. Votre titre doit être renouvelé avant sa fin.`,
      };
    case "aps-change-status":
      return { en: `Your situation: ${status.en}. This card can't be renewed.`, fr: `Votre situation : ${status.fr}. Ce titre n'est pas renouvelable.` };
    case "cvec":
      return { en: "You're a student in France.", fr: "Vous êtes étudiant(e) en France." };
    case "health":
      return eu
        ? { en: "You're an EU/EEA/Swiss citizen new in France.", fr: "Vous êtes citoyen(ne) UE/EEE/Suisse et venez d'arriver." }
        : { en: "You're new in France and not from the EU/EEA/Switzerland.", fr: "Vous venez d'arriver et n'êtes pas citoyen(ne) UE/EEE/Suisse." };
    case "carte-vitale":
      return { en: "You're registering with French health insurance.", fr: "Vous vous inscrivez à l'Assurance Maladie." };
    case "bank":
      return { en: "You said you don't have a French bank account yet.", fr: "Vous avez indiqué ne pas encore avoir de compte bancaire français." };
    case "caf":
      return { en: "You rent a room or flat (Crous or private).", fr: "Vous louez un logement (Crous ou privé)." };
    case "work":
      return { en: `Your situation: ${status.en}. Students can work part-time.`, fr: `Votre situation : ${status.fr}. Les étudiants peuvent travailler à temps partiel.` };
    case "home-insurance":
      return { en: "You rent a room or flat (Crous or private): tenants must insure their home.", fr: "Vous louez un logement (Crous ou privé) : un locataire doit assurer son logement." };
    case "civil-liability":
      return { en: "You're a student in France: internships and schools often ask for this certificate.", fr: "Vous êtes étudiant(e) en France : les stages et les écoles demandent souvent cette attestation." };
    case "tax-return":
      return { en: "You live in France: people who live here usually declare their income each spring, students included.", fr: "Vous vivez en France : les personnes qui y vivent déclarent en général leurs revenus chaque printemps, étudiants compris." };
    case "gh-eef-file":
    case "gh-accept-offer":
      return { en: "You said you're applying to a French school yourself, from Ghana.", fr: "Vous avez indiqué candidater vous-même depuis le Ghana." };
    case "gh-eef-exchange":
      return { en: "You said you're coming on an exchange programme, from Ghana.", fr: "Vous avez indiqué venir en échange depuis le Ghana." };
    case "gh-eef-fee":
    case "gh-eef-interview":
      return { en: "Ghana residents admitted to a French school go through Études en France.", fr: "Les résidents du Ghana admis dans une école française passent par Études en France." };
    case "gh-blocked-account":
    case "gh-first-housing":
    case "gh-visa-apply":
    case "gh-visa-appointment":
      return { en: "You need a long-stay student visa, applied for in Ghana.", fr: "Il vous faut un visa long séjour étudiant, demandé au Ghana." };
    case "ab-eef-file":
    case "ab-eef-exchange":
    case "ab-eef-fee":
    case "ab-eef-interview":
    case "ab-accept-offer":
      return lives("You live in {c}, where students go through Études en France.", "Vous habitez dans un pays où les étudiants passent par Études en France ({c}).");
    case "ab-exchange-place":
      return { en: "You said you're coming on an exchange programme: your home university nominates you.", fr: "Vous avez indiqué venir en échange : votre université d'origine vous propose." };
    case "ab-direct-apply":
    case "ab-direct-admission":
      return lives("You live in {c}, where students apply to French schools directly, without Études en France.", "Vous habitez dans un pays où l'on candidate directement auprès des écoles, sans Études en France ({c}).");
    case "ab-unclear-ask":
      return lives("You live in {c}, where official lists disagree about Études en France.", "Vous habitez dans un pays pour lequel les listes officielles ne sont pas d'accord sur Études en France ({c}).");
    case "ab-funds":
    case "ab-first-housing":
    case "ab-visa-apply":
    case "ab-visa-appointment":
      return lives("You live in {c} and aren't an EU, EEA or Swiss citizen, so you need a long-stay student visa.", "Vous n'êtes pas citoyen·ne de l'UE, de l'EEE ou de Suisse : il vous faut un visa long séjour étudiant, demandé depuis votre pays de résidence ({c}).");
    case "ab-eu-apply":
      return { en: "You're an EU, EEA or Swiss citizen: no visa and no Études en France file.", fr: "Vous êtes citoyen·ne de l'UE, de l'EEE ou de Suisse : ni visa, ni dossier Études en France." };
    case "ab-eu-health-card":
      return { en: "You're an EU, EEA or Swiss citizen coming to France: your European card covers your health care.", fr: "Vous êtes citoyen·ne de l'UE, de l'EEE ou de Suisse et venez en France : votre carte européenne couvre vos soins." };
    default:
      return null;
  }
}
