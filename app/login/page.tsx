"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, FingerprintIcon, Loader2Icon, MailCheckIcon } from "lucide-react";
import { isAuthCode, safeNext } from "@/lib/supabase/config";
import { AuthShell, GoogleLogo, LangSwitch } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/Photo";
import { StoryCard } from "@/components/StoryCard";
import { photo } from "@/data/photos";
import { getSupabase } from "@/lib/supabase/client";
import { passkeyErrorKind } from "@/lib/passkeys";
import { usePasskeys } from "@/lib/usePasskeys";
import { rememberAuthChoice, useUser } from "@/lib/useUser";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { COPY } from "./login.copy";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOLDOWN = 60; // Supabase allows one sign-in email per address per minute

/**
 * Leaves the sign-in page with a full page load, on purpose. Links prefetched before the visitor chose
 * were answered with a redirect back to this page (proxy.ts), and the Next.js router remembers that:
 * router.push() would follow the remembered redirect and stay here until a refresh.
 */
function leaveLogin(next: string, replace = false) {
  const url = new URL(next === "/login" ? "/settings" : next, window.location.origin);
  const to = url.origin === window.location.origin ? url.href : "/start";
  if (replace) window.location.replace(to);
  else window.location.assign(to);
}

export default function LoginPage() {
  const supabase = getSupabase();
  const { user, ready } = useUser();
  const [lang, setLang] = useLang();
  const t = COPY[lang];
  const passkeys = usePasskeys();
  const welcomePhoto = photo("welcome");

  const [next, setNext] = useState("/start");
  const [mode, setMode] = useState<"welcome" | "checklist" | "signIn">("signIn");
  const [errorKey, setErrorKey] = useState("");
  const [errorText, setErrorText] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"" | "google" | "email" | "code" | "passkey">("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [resent, setResent] = useState(false);

  // Read ?next=, ?welcome= and ?error= on the client (no Suspense boundary needed).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const n = safeNext(q.get("next"));
    setNext(n);
    setMode(q.get("welcome") === "1" ? "welcome" : (n.startsWith("/timeline") || n.startsWith("/start")) ? "checklist" : "signIn");
    setErrorKey(q.get("error") ?? "");
  }, []);

  // Already signed in: nothing to do here.
  useEffect(() => {
    if (ready && user) leaveLogin(next, true);
  }, [ready, user, next]);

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

  // A passkey signs in to an account that already has one (added in Settings). Closing the prompt says nothing.
  async function passkey() {
    if (!supabase) return;
    setBusy("passkey");
    setErrorKey("");
    setErrorText("");
    const { error } = await supabase.auth.signInWithPasskey();
    if (error) {
      if (passkeyErrorKind(error) !== "cancelled") {
        console.warn("passkey sign-in failed", error);
        setErrorText(t.passkeyError);
      }
      setBusy("");
      return;
    }
    rememberAuthChoice("account");
    leaveLogin(next, true); // keep the spinner until the page changes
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
    leaveLogin(next, true); // the session is stored; keep the spinner until the page changes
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
    leaveLogin(next);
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
            <p role="status" className="text-muted-foreground">{t.sentText[0]}<strong className="font-medium break-all text-foreground">{sentTo}</strong>{t.sentText[1]}</p>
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
          {/* Phones see this welcome page first (proxy.ts), so the welcome photo is here too, small enough
              that "Continue without an account" stays on screen at 390x844. Large screens have the side panel. */}
          {mode === "welcome" && welcomePhoto && (
            <div className="relative h-32 overflow-hidden rounded-2xl bg-muted lg:hidden">
              <Photo photo={welcomePhoto} decorative position="50% 12%" sizes="(min-width: 1024px) 1px, (min-width: 448px) 416px, calc(100vw - 40px)" />
            </div>
          )}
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

              {passkeys && (
                <Button variant="outline" size="lg" className="h-12 gap-3 text-[15px] font-semibold" onClick={passkey} disabled={!!busy}>
                  {busy === "passkey" ? <Loader2Icon aria-hidden className="size-5 animate-spin motion-reduce:animate-none" /> : <FingerprintIcon aria-hidden className="size-5" />}
                  {t.passkey}
                </Button>
              )}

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

          {/* Phones skip the landing page (proxy.ts) and see this first: the story card shows what the app
              does, below "Continue without an account" so that stays on screen at 390x844. */}
          {mode === "welcome" && <StoryCard layout="phone" />}

          {supabase && <p className="text-xs leading-relaxed text-muted-foreground">{t.legal[0]}{privacyLink}{t.legal[1]}</p>}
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
