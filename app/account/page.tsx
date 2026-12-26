"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangleIcon, ArrowRightIcon, CloudIcon, ListChecksIcon, Loader2Icon, LogOutIcon, Trash2Icon } from "lucide-react";
import { AuthShell, GoogleLogo, LangSwitch } from "@/components/auth/AuthShell";
import { Button, buttonVariants } from "@/components/ui/button";
import { getSupabase } from "@/lib/supabase/client";
import { clearPersonalDeviceData } from "@/lib/deviceData";
import { rememberAuthChoice, useUser } from "@/lib/useUser";
import { useLang, type Lang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { COPY } from "./account.copy";

const fmt = (iso: string, lang: Lang, withTime = false) =>
  new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric", month: "long", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));

export default function AccountPage() {
  const router = useRouter();
  const supabase = getSupabase();
  const { user, ready } = useUser();
  const [lang, setLang] = useLang();
  const t = COPY[lang];

  const [savedAt, setSavedAt] = useState<string | null | undefined>(undefined); // undefined = loading
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState<"" | "out" | "delete">("");
  const [error, setError] = useState("");
  const [deleted, setDeleted] = useState(false);
  const [clearDevice, setClearDevice] = useState(false);

  // Not signed in: go to sign-in, then come back here.
  useEffect(() => {
    if (supabase && ready && !user && !deleted) router.replace("/login?next=/account");
  }, [supabase, ready, user, deleted, router]);

  // Last save: the V2 journey tables, or the V1 checklist row for accounts not opened since V2.
  useEffect(() => {
    if (!supabase || !user) return;
    (async () => {
      const latest = await Promise.all([
        supabase.from("student_journeys").select("updated_at").eq("user_id", user.id).maybeSingle(),
        supabase.from("student_task_progress").select("updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
        supabase.from("student_profiles").select("updated_at").eq("user_id", user.id).maybeSingle(),
        supabase.from("checklists").select("updated_at").eq("user_id", user.id).maybeSingle(),
      ]);
      const stamps = latest.map((r) => (r.data as { updated_at?: string } | null)?.updated_at).filter((d): d is string => !!d).sort();
      setSavedAt(stamps.at(-1) ?? null);
    })();
  }, [supabase, user]);

  // The profile menu's "Sign out" opens this page at #sign-out: bring that section into view once it exists.
  const showPage = !!(supabase && ready && user);
  useEffect(() => {
    if (showPage && window.location.hash === "#sign-out") document.getElementById("sign-out")?.scrollIntoView({ block: "center" });
  }, [showPage]);

  async function signOut() {
    if (!supabase) return;
    setBusy("out");
    await supabase.auth.signOut();
    if (clearDevice) clearPersonalDeviceData();
    router.replace("/");
  }

  async function deleteAccount() {
    if (!supabase) return;
    setBusy("delete");
    setError("");
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      console.warn("delete account failed", error.message);
      setError(t.deleteError);
      setBusy("");
      return;
    }
    setDeleted(true);
    await supabase.auth.signOut({ scope: "local" }); // the session no longer exists on the server
    clearPersonalDeviceData();
    rememberAuthChoice("guest");
    setBusy("");
  }

  const card = "rounded-2xl border border-border bg-card p-5";

  if (deleted) {
    return (
      <AuthShell lang={lang}>
        <LangSwitch lang={lang} onChange={setLang} />
        <div className="flex flex-col gap-4" role="status">
          <h1 className="text-3xl font-semibold tracking-tight">{t.deleted}</h1>
          <Link href="/" className={cn(buttonVariants({ size: "lg" }), "h-11 self-start font-semibold")}>
            {t.home}
          </Link>
        </div>
      </AuthShell>
    );
  }

  if (!supabase) {
    return (
      <AuthShell lang={lang}>
        <p className="text-muted-foreground">{t.notSetUp}</p>
      </AuthShell>
    );
  }

  if (!ready || !user) {
    return (
      <AuthShell lang={lang}>
        <div className="flex h-60 items-center justify-center">
          <Loader2Icon aria-label="Loading" className="size-6 animate-spin text-muted-foreground motion-reduce:animate-none" />
        </div>
      </AuthShell>
    );
  }

  const meta = user.user_metadata ?? {};
  const name: string = meta.full_name || meta.name || user.email?.split("@")[0] || "";
  const avatar: string | undefined = meta.avatar_url || meta.picture;
  const provider = user.app_metadata?.provider === "google" ? "Google" : "email";

  return (
    <AuthShell lang={lang}>
      <LangSwitch lang={lang} onChange={setLang} />
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>

      {/* Profile */}
      <section className={cn(card, "flex items-center gap-4")}>
        {avatar ? (
          // Plain <img>: Google avatars come from many hosts; no next/image config needed.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt="" referrerPolicy="no-referrer" className="size-14 shrink-0 rounded-full object-cover" />
        ) : (
          <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand text-xl font-semibold text-brand-foreground uppercase">
            {name.slice(0, 1)}
          </span>
        )}
        <div className="flex min-w-0 flex-col">
          <p className="truncate font-semibold">{name}</p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            {provider === "Google" && <GoogleLogo />}
            {t.signedInWith(provider === "Google" ? "Google" : lang === "fr" ? "un lien e-mail" : "an email link")}
            {user.created_at && <> · {t.memberSince(fmt(user.created_at, lang))}</>}
          </p>
        </div>
      </section>

      {/* Checklist */}
      <section className={cn(card, "flex flex-col gap-3")}>
        <h2 className="flex items-center gap-2 font-semibold">
          <ListChecksIcon aria-hidden className="size-5 text-brand" /> {t.checklist}
        </h2>
        {savedAt === undefined ? (
          <div className="h-5 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        ) : (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            {savedAt && <CloudIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-green-700 dark:text-green-400" />}
            {savedAt ? t.savedAt(fmt(savedAt, lang, true)) : t.notSaved}
          </p>
        )}
        <Link href={savedAt ? "/journey" : "/start"} className={cn(buttonVariants({ size: "lg" }), "h-11 self-start font-semibold")}>
          {savedAt ? t.open : t.build} <ArrowRightIcon data-icon="inline-end" />
        </Link>
      </section>

      {/* Sign out */}
      <section id="sign-out" className="flex scroll-mt-24 flex-col gap-1.5">
        <Button variant="outline" size="lg" className="h-11 self-start" onClick={signOut} disabled={!!busy}>
          {busy === "out" ? <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none" data-icon="inline-start" /> : <LogOutIcon data-icon="inline-start" />}
          {t.signOut}
        </Button>
        <p className="text-xs text-muted-foreground">{t.signOutHint}</p>
        <label className="mt-1 flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={clearDevice}
            onChange={(e) => setClearDevice(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]"
          />
          <span className="flex flex-col">
            {t.clearDevice}
            <span className="text-xs text-muted-foreground">{t.clearDeviceHint}</span>
          </span>
        </label>
      </section>

      {/* Danger zone */}
      <section className="flex flex-col gap-3 rounded-2xl border border-destructive/30 p-5">
        <h2 className="flex items-center gap-2 font-semibold text-destructive">
          <AlertTriangleIcon aria-hidden className="size-5" /> {t.danger}
        </h2>
        <p className="text-sm text-muted-foreground">{t.dangerText}</p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {confirming ? (
          <div className="flex flex-col gap-3" role="alertdialog" aria-label={t.confirm}>
            <p className="text-sm font-medium">{t.confirm}</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="destructive" size="lg" className="h-11" onClick={deleteAccount} disabled={busy === "delete"}>
                {busy === "delete" ? <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none" data-icon="inline-start" /> : <Trash2Icon data-icon="inline-start" />}
                {t.confirmCta}
              </Button>
              <Button variant="ghost" size="lg" className="h-11" onClick={() => setConfirming(false)} disabled={busy === "delete"}>
                {t.cancel}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="outline" size="lg" className="h-11 self-start border-destructive/40 text-destructive hover:bg-destructive/5 hover:text-destructive" onClick={() => setConfirming(true)}>
            <Trash2Icon data-icon="inline-start" /> {t.deleteCta}
          </Button>
        )}
      </section>

      <Link href="/privacy" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground">
        {t.privacy}
      </Link>
    </AuthShell>
  );
}
