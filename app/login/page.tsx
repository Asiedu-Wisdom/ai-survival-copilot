"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, Loader2Icon, MailCheckIcon } from "lucide-react";
import { isAuthCode, safeNext } from "@/lib/supabase/config";
import { AuthShell, GoogleLogo, LangSwitch } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { getSupabase } from "@/lib/supabase/client";
import { rememberAuthChoice, useUser } from "@/lib/useUser";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";

const COPY = {
  en: {
    welcome: { title: "Get started", sub: "Create a free account to save your progress on every device, or continue without one." },
    checklist: { title: "Save your checklist", sub: "Sign in to keep your checklist and documents on every phone and computer." },
    signIn: { title: "Sign in", sub: "Welcome back. Sign in to get your checklist on this device." },
    google: "Continue with Google",
    or: "or",
    emailLabel: "Email address",
    emailCta: "Continue with email",
    emailHint: "We'll email you a sign-in code. No password needed.",
    guestCta: "Continue without an account",
    guestHint: "Your checklist is saved on this device only. You can create an account any time.",
    legal: (privacy: React.ReactNode) => <>By continuing, you agree to our {privacy}. We only store your email and your checklist.</>,
    privacy: "Privacy policy",
    sentTitle: "Check your inbox",
    sentText: (email: React.ReactNode) => <>We sent a sign-in code to {email}. Enter it below.</>,
    codeLabel: "Sign-in code",
    codeCta: "Sign in",
    badCode: "That code is wrong or has expired. Check the email again, or send a new code.",
    sentHelp: "Can't find it? Check your spam folder. The code expires after one hour. The email may also contain a link: it only works in the browser you're using now.",
    resend: "Send a new code",
    resendIn: (s: number) => `Resend in ${s}s`,
    resent: "A new code is on its way.",
    otherEmail: "Use a different email",
    invalidEmail: "Enter a valid email address.",
    tooMany: "Too many emails were sent. Please wait a minute and try again.",
    notSetUp: "Accounts aren't available on this site yet. You can still use everything without one.",
    errors: {
      callback: "Sign-in didn't finish. Please try again.",
      link: "This sign-in link is invalid or has expired. Request a new one below.",
      browser: "That link was opened in a different browser or device. Request a new link and open it in this browser, or continue with Google.",
    } as Record<string, string>,
  },
  fr: {
    welcome: { title: "Bienvenue", sub: "Créez un compte gratuit pour sauvegarder votre progression sur tous vos appareils, ou continuez sans compte." },
    checklist: { title: "Sauvegardez votre checklist", sub: "Connectez-vous pour retrouver votre checklist et vos documents sur tous vos appareils." },
    signIn: { title: "Connexion", sub: "Bon retour. Connectez-vous pour retrouver votre checklist sur cet appareil." },
    google: "Continuer avec Google",
    or: "ou",
    emailLabel: "Adresse e-mail",
    emailCta: "Continuer avec l'e-mail",
    emailHint: "Nous vous envoyons un code de connexion par e-mail. Pas de mot de passe.",
    guestCta: "Continuer sans compte",
    guestHint: "Votre checklist reste sur cet appareil uniquement. Vous pourrez créer un compte à tout moment.",
    legal: (privacy: React.ReactNode) => <>En continuant, vous acceptez notre {privacy}. Nous ne conservons que votre e-mail et votre checklist.</>,
    privacy: "politique de confidentialité",
    sentTitle: "Consultez vos e-mails",
    sentText: (email: React.ReactNode) => <>Nous avons envoyé un code de connexion à {email}. Saisissez-le ci-dessous.</>,
    codeLabel: "Code de connexion",
    codeCta: "Se connecter",
    badCode: "Ce code est incorrect ou a expiré. Vérifiez l'e-mail, ou demandez un nouveau code.",
    sentHelp: "Vous ne le trouvez pas ? Vérifiez vos spams. Le code expire au bout d'une heure. L'e-mail peut aussi contenir un lien : il ne fonctionne que dans le navigateur que vous utilisez maintenant.",
    resend: "Envoyer un nouveau code",
    resendIn: (s: number) => `Renvoyer dans ${s} s`,
    resent: "Un nouveau code est en route.",
    otherEmail: "Utiliser une autre adresse",
    invalidEmail: "Saisissez une adresse e-mail valide.",
    tooMany: "Trop d'e-mails envoyés. Patientez une minute puis réessayez.",
    notSetUp: "Les comptes ne sont pas encore disponibles sur ce site. Tout fonctionne quand même sans compte.",
    errors: {
      callback: "La connexion n'a pas abouti. Réessayez.",
      link: "Ce lien de connexion n'est plus valable. Demandez-en un nouveau ci-dessous.",
      browser: "Ce lien a été ouvert dans un autre navigateur ou appareil. Demandez un nouveau lien et ouvrez-le dans ce navigateur, ou continuez avec Google.",
    } as Record<string, string>,
  },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOLDOWN = 60; // Supabase allows one sign-in email per address per minute

export default function LoginPage() {
  const router = useRouter();
  const supabase = getSupabase();
  const { user, ready } = useUser();
  const [lang, setLang] = useLang();
  const t = COPY[lang];

  const [next, setNext] = useState("/timeline");
  const [mode, setMode] = useState<"welcome" | "checklist" | "signIn">("signIn");
  const [errorKey, setErrorKey] = useState("");
  const [errorText, setErrorText] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"" | "google" | "email" | "code">("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [resent, setResent] = useState(false);

  // Read ?next=, ?welcome= and ?error= on the client (no Suspense boundary needed).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const n = safeNext(q.get("next"));
    setNext(n);
    setMode(q.get("welcome") === "1" ? "welcome" : n.startsWith("/timeline") ? "checklist" : "signIn");
    setErrorKey(q.get("error") ?? "");
  }, []);

  // Already signed in: nothing to do here.
  useEffect(() => {
    if (ready && user) router.replace(next === "/login" ? "/account" : next);
  }, [ready, user, next, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const error = errorText || (errorKey ? t.errors[errorKey] ?? t.errors.callback : "");
  const callback = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function google() {
    if (!supabase) return;
    setBusy("google");
    setErrorKey("");
    setErrorText("");
    rememberAuthChoice("account");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback() } });
    // On success the browser leaves for Google, so only errors land here.
    if (error) {
      setErrorText(error.message);
      setBusy("");
    }
  }

  async function sendLink(to: string) {
    if (!supabase) return false;
    setBusy("email");
    setErrorKey("");
    setErrorText("");
    rememberAuthChoice("account");
    const { error } = await supabase.auth.signInWithOtp({ email: to, options: { emailRedirectTo: callback() } });
    setBusy("");
    if (error) {
      setErrorText(error.status === 429 ? t.tooMany : error.message);
      return false;
    }
    setCooldown(COOLDOWN);
    setCode("");
    return true;
  }

  // The code from the email signs in right here, so it also works in an installed app
  // (on iPhone a home-screen app doesn't share storage with Safari, where email links open).
  async function onCodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const token = code.replace(/\D/g, "");
    if (!isAuthCode(token)) {
      setErrorText(t.badCode);
      return;
    }
    setBusy("code");
    setErrorText("");
    setResent(false);
    const { error } = await supabase.auth.verifyOtp({ email: sentTo, token, type: "email" });
    if (error) {
      setErrorText(error.status === 429 ? t.tooMany : t.badCode);
      setBusy("");
      return;
    }
    router.replace(next); // the session is stored; keep the spinner until the page changes
  }

  async function onEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    const to = email.trim();
    if (!EMAIL_RE.test(to)) {
      setErrorText(t.invalidEmail);
      return;
    }
    if (await sendLink(to)) setSentTo(to);
  }

  function continueAsGuest() {
    rememberAuthChoice("guest");
    router.push(next);
  }

  const heading = t[mode];
  const privacyLink = (
    <Link href="/privacy" className="font-medium text-foreground underline underline-offset-4 hover:text-brand">
      {t.privacy}
    </Link>
  );

  return (
    <AuthShell lang={lang}>
      <LangSwitch lang={lang} onChange={setLang} />

      {sentTo ? (
        // ---------- Check your inbox ----------
        <div className="flex flex-col gap-6">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
            <MailCheckIcon aria-hidden className="size-6" />
          </span>
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">{t.sentTitle}</h1>
            <p role="status" className="text-muted-foreground">{t.sentText(<strong className="font-medium break-all text-foreground">{sentTo}</strong>)}</p>
          </div>
          <form onSubmit={onCodeSubmit} className="flex flex-col gap-2" noValidate>
            <label htmlFor="code" className="text-sm font-medium">
              {t.codeLabel}
            </label>
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={10}
              autoFocus
              value={code}
              onChange={(e) => { setCode(e.target.value.replace(/\D/g, "")); if (errorText === t.badCode) setErrorText(""); }}
              placeholder="123456"
              aria-invalid={errorText === t.badCode || undefined}
              className="h-14 w-full rounded-lg border border-input bg-background px-3.5 text-center font-mono text-2xl tracking-[0.4em] outline-none transition-colors placeholder:text-muted-foreground/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
            />
            <Button type="submit" size="lg" className="mt-1 h-12 text-[15px] font-semibold" disabled={busy === "code" || code.length < 6}>
              {busy === "code" && <Loader2Icon aria-hidden className="size-5 animate-spin motion-reduce:animate-none" />}
              {t.codeCta}
            </Button>
          </form>
          {error && <ErrorNote text={error} />}
          {resent && !error && <p className="text-sm text-green-700 dark:text-green-400">{t.resent}</p>}
          <p className="text-sm text-muted-foreground">{t.sentHelp}</p>
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              size="lg"
              className="h-11"
              disabled={cooldown > 0 || busy === "email"}
              onClick={async () => setResent(await sendLink(sentTo))}
            >
              {busy === "email" && <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none" data-icon="inline-start" />}
              {cooldown > 0 ? t.resendIn(cooldown) : t.resend}
            </Button>
            <Button variant="ghost" size="lg" className="h-11" onClick={() => { setSentTo(""); setResent(false); setCode(""); setErrorText(""); }}>
              {t.otherEmail}
            </Button>
          </div>
        </div>
      ) : (
        // ---------- Sign-in options ----------
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{heading.title}</h1>
            <p className="text-muted-foreground">{heading.sub}</p>
          </div>

          {error && <ErrorNote text={error} />}

          {!supabase ? (
            <p className="rounded-xl border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">{t.notSetUp}</p>
          ) : !ready ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2Icon aria-label="Loading" className="size-6 animate-spin text-muted-foreground motion-reduce:animate-none" />
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <Button variant="outline" size="lg" className="h-12 gap-3 text-[15px] font-semibold" onClick={google} disabled={!!busy}>
                {busy === "google" ? <Loader2Icon aria-hidden className="size-5 animate-spin motion-reduce:animate-none" /> : <GoogleLogo />}
                {t.google}
              </Button>

              <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
                <span className="h-px flex-1 bg-border" /> {t.or} <span className="h-px flex-1 bg-border" />
              </div>

              <form onSubmit={onEmailSubmit} className="flex flex-col gap-2" noValidate>
                <label htmlFor="email" className="text-sm font-medium">
                  {t.emailLabel}
                </label>
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (errorText === t.invalidEmail) setErrorText(""); }}
                  placeholder="you@example.com"
                  aria-invalid={errorText === t.invalidEmail || undefined}
                  className="h-12 w-full rounded-lg border border-input bg-background px-3.5 text-base outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
                />
                <Button type="submit" size="lg" className="mt-1 h-12 text-[15px] font-semibold" disabled={busy === "email"}>
                  {busy === "email" && <Loader2Icon aria-hidden className="size-5 animate-spin motion-reduce:animate-none" />}
                  {t.emailCta}
                </Button>
                <p className="text-xs text-muted-foreground">{t.emailHint}</p>
              </form>
            </div>
          )}

          <div className="flex flex-col gap-2 border-t border-border pt-6">
            <button
              type="button"
              onClick={continueAsGuest}
              className="group/guest -mx-2 flex min-h-11 items-center justify-between rounded-lg px-2 text-left font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {t.guestCta}
              <ArrowRightIcon aria-hidden className="size-4 transition-transform group-hover/guest:translate-x-0.5" />
            </button>
            <p className="text-xs text-muted-foreground">{t.guestHint}</p>
          </div>

          {supabase && <p className="text-xs leading-relaxed text-muted-foreground">{t.legal(privacyLink)}</p>}
        </div>
      )}
    </AuthShell>
  );
}

function ErrorNote({ text }: { text: string }) {
  return (
    <p role="alert" className={cn("rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive")}>
      {text}
    </p>
  );
}
