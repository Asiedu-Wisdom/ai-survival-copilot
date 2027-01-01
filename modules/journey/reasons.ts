// "Why you see this task": the profile answer that made timeline.ts include it.
// Each reason mirrors the condition in buildTimeline; tests check every task has one.
import { STATUS_LABELS, type Profile } from "./timeline.ts";

type L = { en: string; fr: string };

export function whyShown(taskId: string, p: Profile): L | null {
  const eu = p.nationality === "eu";
  const status = STATUS_LABELS[p.status];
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
    default:
      return null;
  }
}
