import type { Metadata } from "next";
import Link from "next/link";
import { PHOTOS } from "@/data/photos";
import { SAVED_DAYS } from "@/lib/saved";

// ─────────────────────────────────────────────────────────────────────────────
// FILL THIS IN before publishing the Google sign-in app or sharing the site.
// The law (GDPR) requires the person or organisation running the site to be named,
// with a way to contact them. The region is in Supabase → Project Settings → General.
const OWNER = {
  name: "", // e.g. "Jane Doe" or "Survival Copilot (association loi 1901)"
  email: "", // a contact address you check, e.g. "privacy@yourdomain.com"
  dataRegion: { en: "the European Union", fr: "l'Union européenne" }, // where your Supabase project is hosted
};
const LAST_UPDATED = { en: "31 December 2026", fr: "31 décembre 2026" };
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: "Privacy policy — Survival Copilot",
  description: "What Survival Copilot stores, why, for how long, and how to delete it.",
};

const filled = Boolean(OWNER.name && OWNER.email);
const contact = (fr = false) =>
  filled ? (
    <>
      {OWNER.name}, <a href={`mailto:${OWNER.email}`}>{OWNER.email}</a>
    </>
  ) : (
    <mark>{fr ? "[nom et e-mail du responsable à compléter]" : "[site owner name and email to be added]"}</mark>
  );

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Photos by other people (data/photos.ts). The section is hidden when there are none. */
const CREDITED = PHOTOS.filter((p) => p.credit);

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-[max(1rem,env(safe-area-inset-left))] pt-8 pb-16">
      <article className="prose-policy flex flex-col gap-4 text-[15px] leading-relaxed">
        <p className="text-xs font-semibold tracking-widest text-brand uppercase">Privacy · Confidentialité</p>
        <h1 className="font-display text-5xl leading-[0.95] tracking-tight uppercase">Privacy policy</h1>
        <p className="text-sm text-muted-foreground">
          Last updated {LAST_UPDATED.en}. <a href="#fr">Version française ci-dessous ↓</a>
        </p>

        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/40 p-5">
          <h2>The short version</h2>
          <ul>
            <li>You can use everything without an account. Your checklist is then stored only on your device.</li>
            <li>If you sign in, we store your email and your checklist so you can open it on any device. Nothing else.</li>
            <li>Questions you type in Ask, and messages or screenshots you add in the Scam Checker, are sent to an AI service to get an answer. We don&apos;t keep them.</li>
            <li>No advertising, no tracking cookies, no analytics, and we never sell your data.</li>
            <li>You can delete your account yourself at any time, from Settings.</li>
          </ul>
        </section>

        <h2>Who is responsible</h2>
        <p>Survival Copilot is run by {contact()}. Contact us at that address for any question about your data.</p>

        <h2>What we collect and why</h2>

        <h3>1. Without an account</h3>
        <p>
          Your checklist answers (city, nationality group, visa or permit type, housing, whether you have a French bank account, key dates,
          Crous scholarship), the tasks you tick and your document ticks are saved <strong>in your browser only</strong> (local storage). We
          don&apos;t receive them, except:
        </p>
        <ul>
          <li>
            <strong>Save link:</strong> your checklist is encoded in the link itself. Anyone you send the link to can see that checklist.
          </li>
          <li>
            <strong>Calendar export:</strong> to build the calendar file, your checklist is sent to our server in the request. We use it to
            create the file and don&apos;t store it.
          </li>
        </ul>

        <h3>2. With an account (optional)</h3>
        <ul>
          <li>
            <strong>Your email address</strong>, to sign you in. If you use Google, Google also shares your name and profile picture with
            us. We don&apos;t use them for anything.
          </li>
          <li>
            <strong>Your checklist and document ticks</strong> (the same information as above), so they follow you to every device.
          </li>
        </ul>
        <p>
          Accounts and checklists are stored by our database provider, Supabase, in {OWNER.dataRegion.en}. Each account can only read its own
          checklist.
        </p>

        <h3>3. Ask and the Scam Checker</h3>
        <p>
          When you ask a question, the question, the earlier messages of the conversation and the city you chose are sent to{" "}
          <a href="https://www.anthropic.com/legal/privacy" {...ext}>Anthropic</a>, the company that makes the Claude AI model, which writes the
          answer. When you use the Scam Checker, the message you paste and the screenshots you add are sent to Anthropic in the same way.
          We don&apos;t store your questions, the pasted messages, the screenshots or the answers on our side. Anthropic processes them under
          its own policy, linked above.
        </p>
        <p>
          A screenshot can show other people&apos;s details, such as a landlord&apos;s name or phone number, and your own. Crop them out before
          you add it. Before sending, your device redraws the screenshot, which removes hidden data such as its location. Your device keeps
          the last result and the text we read from the screenshot for {SAVED_DAYS} days, never the screenshot itself.
        </p>
        <p>
          <strong>Please don&apos;t type passport numbers, bank details or other identity numbers</strong> in questions or pasted messages,
          and remove names and phone numbers from messages before pasting them.
        </p>

        <h3>4. Technical data</h3>
        <ul>
          <li>
            <strong>IP address:</strong> used to limit how many AI requests one visitor can make per hour, to protect the service from abuse.
            The count is deleted after about an hour.
          </li>
          <li>
            Our hosting provider, <a href="https://vercel.com/legal/privacy-policy" {...ext}>Vercel</a>, processes requests to the site and may
            keep technical logs (such as IP addresses and the pages requested) for a short time, for security and troubleshooting.
          </li>
        </ul>

        <h2>Cookies and local storage</h2>
        <p>We only use what the site needs to work. No advertising or analytics cookies, so there is no cookie banner.</p>
        <ul>
          <li>Your choice between signing in or continuing without an account (one cookie, kept for one year).</li>
          <li>If you sign in: login cookies that keep you signed in.</li>
          <li>Local storage on your device: your checklist, document ticks and chosen city.</li>
        </ul>

        <h2>Who receives your data</h2>
        <p>Only these service providers, and only to run the site:</p>
        <ul>
          <li>Supabase: accounts and saved checklists</li>
          <li>Anthropic: AI answers for Ask and the Scam Checker</li>
          <li>Vercel: hosting</li>
          <li>Our email provider: sending sign-in links</li>
          <li>Google: only if you choose Continue with Google</li>
        </ul>
        <p>
          Some of these companies are based in the United States. Where data leaves the European Union, they rely on the safeguards required by
          the GDPR, such as the EU–US Data Privacy Framework or the European Commission&apos;s standard contractual clauses.
        </p>

        <h2>Legal basis</h2>
        <p>
          We use your data to provide the service you ask for: answering your question, checking a message, or saving your checklist to your
          account (GDPR art. 6(1)(b)). Rate limiting and security logs rely on our legitimate interest in keeping the service available and
          safe (art. 6(1)(f)).
        </p>

        <h2>How long we keep it</h2>
        <ul>
          <li>Account and saved checklist: until you delete your account or ask us to.</li>
          <li>Accounts with no sign-in for 2 years may be deleted.</li>
          <li>Questions and pasted messages: not stored by us.</li>
          <li>Rate-limit counts: about one hour.</li>
        </ul>

        <h2>Your rights</h2>
        <p>
          You can ask to see, correct, export or delete your data, or object to how we use it, by writing to {contact()}. We answer within one
          month. You can also delete your account yourself: sign in, open Settings and choose “Delete my account”. Deleting your account also deletes your saved checklist. To clear data stored only on your device, clear this site&apos;s data in
          your browser settings.
        </p>
        <p>
          If you think we haven&apos;t respected your rights, you can complain to the French data protection authority,{" "}
          <a href="https://www.cnil.fr/fr/plaintes" {...ext}>the CNIL</a>, or the authority of your country.
        </p>

        <h2>Children</h2>
        <p>Survival Copilot is meant for students. If you are under 15, ask a parent or guardian before creating an account.</p>

        <h2>Changes</h2>
        <p>If we change this policy, we&apos;ll update the date at the top. Important changes will be shown on the site.</p>

        <hr className="my-6 border-border" />

        {/* ─────────────────────────────── Version française ─────────────────────────────── */}
        <div id="fr" className="scroll-mt-24" lang="fr">
          <h1 className="font-display text-5xl leading-[0.95] tracking-tight uppercase">Politique de confidentialité</h1>
          <p className="text-sm text-muted-foreground">Dernière mise à jour : {LAST_UPDATED.fr}.</p>

          <section className="mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-muted/40 p-5">
            <h2>En bref</h2>
            <ul>
              <li>Tout fonctionne sans compte. Votre checklist reste alors uniquement sur votre appareil.</li>
              <li>
                Si vous vous connectez, nous conservons votre adresse e-mail et votre checklist pour que vous la retrouviez sur tous vos
                appareils. Rien d&apos;autre.
              </li>
              <li>
                Les questions posées dans « Ask », et les messages ou captures d&apos;écran ajoutés dans le vérificateur d&apos;arnaque, sont
                envoyés à un service d&apos;IA pour obtenir une réponse. Nous ne les conservons pas.
              </li>
              <li>Pas de publicité, pas de cookies de suivi, pas de mesure d&apos;audience, et nous ne vendons jamais vos données.</li>
              <li>Vous pouvez supprimer votre compte vous-même à tout moment, depuis les Paramètres.</li>
            </ul>
          </section>

          <h2>Responsable du traitement</h2>
          <p>Survival Copilot est édité par {contact(true)}. Écrivez-nous à cette adresse pour toute question sur vos données.</p>

          <h2>Données collectées et finalités</h2>

          <h3>1. Sans compte</h3>
          <p>
            Vos réponses à la checklist (ville, groupe de nationalité, type de visa ou de titre, logement, compte bancaire français ou non, dates
            clés, bourse Crous), les tâches cochées et les documents cochés sont enregistrés <strong>uniquement dans votre navigateur</strong>{" "}
            (stockage local). Nous ne les recevons pas, sauf :
          </p>
          <ul>
            <li>
              <strong>Lien de sauvegarde :</strong> votre checklist est encodée dans le lien. Toute personne à qui vous envoyez ce lien peut la
              voir.
            </li>
            <li>
              <strong>Export agenda :</strong> pour créer le fichier agenda, votre checklist est envoyée à notre serveur dans la requête. Elle
              sert à créer le fichier et n&apos;est pas conservée.
            </li>
          </ul>

          <h3>2. Avec un compte (facultatif)</h3>
          <ul>
            <li>
              <strong>Votre adresse e-mail</strong>, pour vous connecter. Si vous utilisez Google, Google nous transmet aussi votre nom et
              votre photo de profil. Nous ne nous en servons pas.
            </li>
            <li>
              <strong>Votre checklist et vos documents cochés</strong> (les mêmes informations que ci-dessus), pour les retrouver sur tous vos
              appareils.
            </li>
          </ul>
          <p>
            Les comptes et checklists sont hébergés par notre fournisseur de base de données, Supabase, dans {OWNER.dataRegion.fr}. Chaque
            compte ne peut lire que sa propre checklist.
          </p>

          <h3>3. « Ask » et le vérificateur d&apos;arnaque</h3>
          <p>
            Quand vous posez une question, la question, les messages précédents de la conversation et la ville choisie sont envoyés à{" "}
            <a href="https://www.anthropic.com/legal/privacy" {...ext}>Anthropic</a>, l&apos;entreprise qui développe le modèle d&apos;IA
            Claude, qui rédige la réponse. Avec le vérificateur d&apos;arnaque, le message collé et les captures d&apos;écran ajoutées sont envoyés
            à Anthropic de la même façon. Nous ne conservons ni vos questions, ni les messages collés, ni les captures, ni les réponses.
            Anthropic les traite selon sa propre politique (lien ci-dessus).
          </p>
          <p>
            Une capture peut montrer les informations d&apos;autres personnes, comme le nom ou le numéro d&apos;un propriétaire, et les vôtres.
            Recadrez-la avant de l&apos;ajouter. Avant l&apos;envoi, votre appareil redessine la capture, ce qui retire les données cachées comme
            sa localisation. Votre appareil garde le dernier résultat et le texte lu dans la capture {SAVED_DAYS} jours, jamais
            la capture elle-même.
          </p>
          <p>
            <strong>N&apos;écrivez pas de numéro de passeport, de coordonnées bancaires ou d&apos;autres numéros d&apos;identité</strong> dans
            vos questions ou messages, et retirez noms et numéros de téléphone des messages avant de les coller.
          </p>

          <h3>4. Données techniques</h3>
          <ul>
            <li>
              <strong>Adresse IP :</strong> utilisée pour limiter le nombre de requêtes d&apos;IA par visiteur et par heure, afin de protéger
              le service contre les abus. Le compteur est effacé après environ une heure.
            </li>
            <li>
              Notre hébergeur, <a href="https://vercel.com/legal/privacy-policy" {...ext}>Vercel</a>, traite les requêtes envoyées au site et
              peut conserver brièvement des journaux techniques (adresses IP, pages demandées) pour la sécurité et le dépannage.
            </li>
          </ul>

          <h2>Cookies et stockage local</h2>
          <p>
            Nous utilisons uniquement ce qui est nécessaire au fonctionnement du site. Aucun cookie publicitaire ni de mesure d&apos;audience,
            donc pas de bandeau cookies.
          </p>
          <ul>
            <li>Votre choix entre vous connecter ou continuer sans compte (un cookie, conservé un an).</li>
            <li>Si vous êtes connecté·e : les cookies de connexion qui vous gardent connecté·e.</li>
            <li>Stockage local sur votre appareil : checklist, documents cochés et ville choisie.</li>
          </ul>

          <h2>Destinataires</h2>
          <p>Uniquement ces prestataires, et seulement pour faire fonctionner le site :</p>
          <ul>
            <li>Supabase : comptes et checklists enregistrées</li>
            <li>Anthropic : réponses de l&apos;IA pour « Ask » et le vérificateur d&apos;arnaque</li>
            <li>Vercel : hébergement</li>
            <li>Notre prestataire d&apos;e-mail : envoi des liens de connexion</li>
            <li>Google : seulement si vous choisissez « Continuer avec Google »</li>
          </ul>
          <p>
            Certaines de ces entreprises sont établies aux États-Unis. Lorsque des données quittent l&apos;Union européenne, elles s&apos;appuient
            sur les garanties exigées par le RGPD, comme le Data Privacy Framework UE–États-Unis ou les clauses contractuelles types de la
            Commission européenne.
          </p>

          <h2>Base légale</h2>
          <p>
            Nous utilisons vos données pour fournir le service que vous demandez : répondre à votre question, vérifier un message ou enregistrer
            votre checklist dans votre compte (RGPD art. 6.1.b). La limitation des requêtes et les journaux de sécurité reposent sur notre
            intérêt légitime à garder le service disponible et sûr (art. 6.1.f).
          </p>

          <h2>Durée de conservation</h2>
          <ul>
            <li>Compte et checklist enregistrée : jusqu&apos;à ce que vous supprimiez votre compte ou nous le demandiez.</li>
            <li>Les comptes sans connexion pendant 2 ans peuvent être supprimés.</li>
            <li>Questions et messages collés : non conservés par nous.</li>
            <li>Compteurs de limitation : environ une heure.</li>
          </ul>

          <h2>Vos droits</h2>
          <p>
            Vous pouvez demander l&apos;accès, la rectification, l&apos;export ou la suppression de vos données, ou vous opposer à leur
            utilisation, en écrivant à {contact(true)}. Nous répondons sous un mois. Vous pouvez aussi supprimer votre compte vous-même : connectez-vous, ouvrez les Paramètres et choisissez « Supprimer mon compte ». La suppression du compte supprime aussi la checklist
            enregistrée. Pour effacer les données stockées uniquement sur votre appareil, effacez les données de ce site dans les réglages de
            votre navigateur.
          </p>
          <p>
            Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la{" "}
            <a href="https://www.cnil.fr/fr/plaintes" {...ext}>CNIL</a> ou à l&apos;autorité de votre pays.
          </p>

          <h2>Mineurs</h2>
          <p>Survival Copilot s&apos;adresse aux étudiants. Si vous avez moins de 15 ans, demandez l&apos;accord d&apos;un parent avant de créer un compte.</p>

          <h2>Modifications</h2>
          <p>En cas de modification, nous mettrons à jour la date ci-dessus. Les changements importants seront signalés sur le site.</p>
        </div>

        {CREDITED.length > 0 && (
          <section id="photo-credits" aria-labelledby="photo-credits-title" className="mt-4 flex flex-col gap-3 border-t border-border pt-6">
            <h2 id="photo-credits-title">Photo credits · Crédits photo</h2>
            <ul>
              {CREDITED.map((p) => (
                <li key={p.id}>
                  {p.alt.en} / <span lang="fr">{p.alt.fr}</span>:{" "}
                  {p.sourceUrl ? <a href={p.sourceUrl} {...ext}>{p.credit}</a> : p.credit}
                  {p.licence && <>, {p.licence}</>}.
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-6 text-sm">
          <Link href="/">← Back to Survival Copilot / Retour à l&apos;accueil</Link>
        </p>
      </article>
    </main>
  );
}
