"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckIcon, Loader2Icon, LogOutIcon, MailIcon, UserRoundIcon } from "lucide-react";
import { ToolHeading } from "@/components/ToolHeading";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getSupabase } from "@/lib/supabase/client";
import { safeNext } from "@/lib/supabase/config";
import { useUser } from "@/lib/useUser";
import { cn } from "@/lib/utils";

const ERRORS: Record<string, string> = {
  callback: "Sign-in didn't finish. Please try again. / La connexion n'a pas abouti, réessayez.",
  link: "This sign-in link is invalid or has expired. Ask for a new one below. / Ce lien n'est plus valable, demandez-en un nouveau.",
};

function GoogleLogo() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-5">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.6 28.6A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.6l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.7 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default function LoginPage() {
  const supabase = getSupabase();
  const { user, ready } = useUser();
  const [next, setNext] = useState("/timeline");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"" | "google" | "email" | "out">("");
  const [sentTo, setSentTo] = useState("");

  // Read ?next= and ?error= on the client (no Suspense boundary needed).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setNext(safeNext(q.get("next")));
    const e = q.get("error");
    if (e) setError(ERRORS[e] ?? ERRORS.callback);
  }, []);

  const callback = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function google() {
    if (!supabase) return;
    setBusy("google");
    setError("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback() } });
    // On success the browser leaves for Google, so only errors land here.
    if (error) {
      setError(error.message);
      setBusy("");
    }
  }

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !email.trim()) return;
    setBusy("email");
    setError("");
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: callback() } });
    setBusy("");
    if (error) setError(error.status === 429 ? "Too many emails sent. Wait a minute and try again. / Trop d'e-mails, attendez une minute." : error.message);
    else setSentTo(email.trim());
  }

  async function signOut() {
    if (!supabase) return;
    setBusy("out");
    await supabase.auth.signOut();
    setBusy("");
  }

  const fieldCls =
    "h-12 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-[max(1rem,env(safe-area-inset-left))] pt-8 pb-16">
      <ToolHeading
        tool="Account"
        icon={UserRoundIcon}
        title={user ? "Your account" : "Sign in"}
        sub={
          <p>
            Optional. Sign in to keep your checklist and documents on every phone and computer. Everything else works without an account.
            <br />
            Facultatif : connectez-vous pour retrouver votre checklist sur tous vos appareils.
          </p>
        }
      />

      {error && (
        <p role="alert" className="rounded-2xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm">
          {error}
        </p>
      )}

      {!supabase ? (
        <Card className="rounded-2xl">
          <CardContent className="text-sm text-muted-foreground">
            Accounts aren&apos;t set up on this site yet. Your checklist is still saved on this device, and the “Save link” button
            lets you open it anywhere. / Les comptes ne sont pas encore activés.
          </CardContent>
        </Card>
      ) : !ready ? (
        <Loader2Icon aria-label="Loading" className="size-6 animate-spin text-muted-foreground motion-reduce:animate-none" />
      ) : user ? (
        <Card className="rounded-2xl">
          <CardContent className="flex flex-col gap-4">
            <p className="flex items-center gap-2 text-sm">
              <CheckIcon aria-hidden className="size-4 text-green-700 dark:text-green-400" />
              Signed in as <strong className="break-all">{user.email}</strong>
            </p>
            <p className="text-sm text-muted-foreground">Your checklist is saved to your account automatically.</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link href={next} className={cn(buttonVariants({ size: "lg" }), "h-11 flex-1 font-semibold")}>
                Open my checklist
              </Link>
              <Button variant="outline" size="lg" className="h-11" onClick={signOut} disabled={busy === "out"}>
                <LogOutIcon data-icon="inline-start" /> Sign out
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : sentTo ? (
        <Card className="rounded-2xl" role="status">
          <CardContent className="flex flex-col gap-3 text-sm">
            <MailIcon aria-hidden className="size-8 text-brand" />
            <p className="text-base font-semibold">Check your email</p>
            <p>
              We sent a sign-in link to <strong className="break-all">{sentTo}</strong>. Open it to finish signing in. It can take a
              minute; check your spam folder too.
            </p>
            <p className="text-muted-foreground">Nous avons envoyé un lien de connexion à cette adresse. Pensez à vérifier vos spams.</p>
            <Button variant="ghost" className="h-11 self-start" onClick={() => setSentTo("")}>
              Use another email
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-5">
          <Button variant="outline" size="lg" className="h-12 gap-3 text-base font-semibold" onClick={google} disabled={!!busy}>
            {busy === "google" ? <Loader2Icon aria-hidden className="size-5 animate-spin motion-reduce:animate-none" /> : <GoogleLogo />}
            Continue with Google
          </Button>

          <div className="flex items-center gap-3 text-xs text-muted-foreground uppercase" aria-hidden>
            <span className="h-px flex-1 bg-border" /> or / ou <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={sendLink} className="flex flex-col gap-3">
            <label htmlFor="email" className="text-sm font-medium">
              Email / E-mail
            </label>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={fieldCls}
            />
            <Button type="submit" size="lg" className="h-12 text-base font-semibold" disabled={!!busy || !email.trim()}>
              {busy === "email" ? <Loader2Icon aria-hidden className="size-5 animate-spin motion-reduce:animate-none" /> : <MailIcon data-icon="inline-start" />}
              Email me a sign-in link
            </Button>
            <p className="text-xs text-muted-foreground">No password needed. / Pas de mot de passe.</p>
          </form>

          <p className="text-xs text-muted-foreground">
            We store your email and your checklist, nothing else. Don&apos;t put passport or bank numbers in it.
          </p>
        </div>
      )}
    </main>
  );
}
