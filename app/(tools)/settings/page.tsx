"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangleIcon, ArrowRightIcon, ChevronRightIcon, CloudIcon, InfoIcon, KeyRoundIcon, Loader2Icon, LogInIcon, LogOutIcon, PaletteIcon, ShieldCheckIcon, Trash2Icon, UserRoundIcon } from "lucide-react";
import { GoogleLogo } from "@/components/auth/AuthShell";
import { UserAvatar } from "@/components/app/ProfileMenu";
import { ScreenHeader } from "@/components/journey/parts";
import { Button, buttonVariants } from "@/components/ui/button";
import { getSupabase } from "@/lib/supabase/client";
import { clearPersonalDeviceData } from "@/lib/deviceData";
import { LANGS } from "@/lib/i18n";
import { THEMES, type ThemeChoice } from "@/lib/theme";
import { useTheme } from "@/lib/useTheme";
import { usePasskeys } from "@/lib/usePasskeys";
import { rememberAuthChoice, useUser } from "@/lib/useUser";
import { useLang, type Lang } from "@/lib/useLang";
import { MAX_NAME, cleanDisplayName, displayName } from "@/lib/userName";
import { cn } from "@/lib/utils";
import { COPY } from "./settings.copy";
import { PasskeysCard } from "./Passkeys";

const fmt = (iso: string, lang: Lang, withTime = false) =>
  new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric", month: "long", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));

const card = "rounded-2xl border border-border bg-card p-5";
const field = "h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function Section({ id, title, icon: Icon, children }: { id: string; title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="flex items-center gap-2 px-1 text-base font-semibold">
        <Icon aria-hidden className="size-4.5 text-muted-foreground" />{title}
      </h2>
      {children}
    </section>
  );
}

/** Segmented choice (theme, language): one row of buttons, the chosen one raised. */
function Segmented<V extends string>({ label, value, options, onPick }: { label: string; value: V; options: { v: V; title: string; lang?: string }[]; onPick: (v: V) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid gap-1 rounded-2xl bg-muted p-1", options.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          lang={o.lang}
          aria-checked={value === o.v}
          onClick={() => onPick(o.v)}
          className={cn("min-h-11 rounded-xl px-2 text-sm font-medium transition-colors", value === o.v ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
        >
          {o.title}
        </button>
      ))}
    </div>
  );
}

/** Change the name shown on the profile icon and the Dashboard. Saved in the account (user_metadata). */
function NameForm({ current }: { current: string }) {
  const [lang] = useLang();
  const t = COPY[lang].name;
  const supabase = getSupabase();
  const [value, setValue] = useState(current);
  const [state, setState] = useState<"" | "saving" | "saved" | "error">("");
  useEffect(() => setValue(current), [current]);
  const clean = cleanDisplayName(value);
  const changed = clean !== current;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !changed) return;
    setState("saving");
    // The auth listener (useUser) gets USER_UPDATED, so the icon and greeting change at once.
    const { error } = await supabase.auth.updateUser({ data: { display_name: clean } });
    if (error) {
      console.warn("display name not saved", error.message);
      setState("error");
      return;
    }
    setValue(clean);
    setState("saved");
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-1.5">
      <label htmlFor="display-name" className="text-sm font-medium">{t.label}</label>
      <div className="flex gap-2">
        <input
          id="display-name"
          className={field}
          value={value}
          maxLength={MAX_NAME}
          autoComplete="name"
          onChange={(e) => { setValue(e.target.value); setState(""); }}
          aria-describedby="display-name-hint"
        />
        <Button type="submit" size="lg" className="h-11 shrink-0 px-4 font-semibold" disabled={!changed || state === "saving"}>
          {state === "saving" && <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none" data-icon="inline-start" />}
          {t.save}
        </Button>
      </div>
      <p id="display-name-hint" className="text-xs text-muted-foreground">{t.hint}</p>
      <p role="status" className={cn("text-sm", state === "error" ? "text-destructive" : "text-muted-foreground")}>
        {state === "saved" ? t.saved : state === "error" ? t.error : ""}
      </p>
    </form>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const supabase = getSupabase();
  const { user, ready } = useUser();
  const [lang, setLang] = useLang();
  const [theme, setTheme] = useTheme();
  const passkeys = usePasskeys();
  const t = COPY[lang];

  const [savedAt, setSavedAt] = useState<string | null | undefined>(undefined); // undefined = loading
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState<"" | "out" | "delete">("");
  const [error, setError] = useState("");
  const [deleted, setDeleted] = useState(false);
  const [clearDevice, setClearDevice] = useState(false);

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
  const signedIn = !!(supabase && ready && user);
  useEffect(() => {
    if (signedIn && window.location.hash === "#sign-out") document.getElementById("sign-out")?.scrollIntoView({ block: "center" });
  }, [signedIn]);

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

  const provider: "google" | "email" | null = user ? (user.app_metadata?.provider === "google" ? "google" : "email") : null;
  const chosenName = typeof user?.user_metadata?.display_name === "string" ? user.user_metadata.display_name : "";

  let account: React.ReactNode;
  if (deleted) {
    account = (
      <div role="status" className={cn(card, "flex flex-col items-start gap-3")}>
        <p className="font-semibold">{t.deleted}</p>
        <Link href="/" className={cn(buttonVariants({ size: "lg" }), "h-11 font-semibold")}>{t.home}</Link>
      </div>
    );
  } else if (!supabase) {
    account = <p className={cn(card, "text-sm text-muted-foreground")}>{t.notSetUp}</p>;
  } else if (!ready) {
    account = (
      <div className={cn(card, "flex h-32 items-center justify-center")}>
        <Loader2Icon aria-label="Loading" className="size-6 animate-spin text-muted-foreground motion-reduce:animate-none" />
      </div>
    );
  } else if (!user) {
    account = (
      <div className={cn(card, "flex flex-col items-start gap-3")}>
        <span className="flex items-center gap-3">
          <UserAvatar size="size-10" />
          <span className="font-semibold">{t.guest.title}</span>
        </span>
        <p className="text-sm text-muted-foreground">{t.guest.body}</p>
        <Link href="/login?next=/settings" className={cn(buttonVariants({ size: "lg" }), "h-11 font-semibold")}>
          <LogInIcon data-icon="inline-start" />{t.guest.cta}
        </Link>
      </div>
    );
  } else {
    account = (
      <>
        <div className={cn(card, "flex flex-col gap-5")}>
          <div className="flex items-center gap-4">
            <UserAvatar size="size-14" className="text-xl" />
            <div className="flex min-w-0 flex-col">
              <p className="truncate font-semibold">{displayName(user)}</p>
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
              {user.created_at && <p className="mt-0.5 text-xs text-muted-foreground">{t.memberSince(fmt(user.created_at, lang))}</p>}
            </div>
          </div>
          <NameForm current={chosenName} />
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-muted-foreground">{t.email}</dt>
              <dd className="truncate font-medium">{user.email}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">{t.method}</dt>
              <dd className="flex items-center gap-1.5 font-medium">{provider === "google" && <GoogleLogo />}{t.methods[provider ?? "email"]}</dd>
            </div>
          </dl>
        </div>

        <Link href="/profile" className={cn(card, "flex items-center gap-3 py-4 transition-colors hover:bg-muted/50")}>
          <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand"><UserRoundIcon className="size-5" /></span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-medium">{t.myProfile}</span>
            <span className="text-[13px] text-muted-foreground">{t.myProfileHint}</span>
          </span>
          <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </Link>

        {/* Last saved */}
        <div className={cn(card, "flex flex-col gap-3")}>
          <h3 className="font-semibold">{t.checklist}</h3>
          {savedAt === undefined ? (
            <div className="h-5 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          ) : (
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              {savedAt && <CloudIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-green-700 dark:text-green-400" />}
              {savedAt ? t.savedAt(fmt(savedAt, lang, true)) : t.notSaved}
            </p>
          )}
          <Link href={savedAt ? "/journey" : "/start"} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 self-start font-semibold")}>
            {savedAt ? t.open : t.build} <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </div>

        {/* Sign out */}
        <div id="sign-out" className={cn(card, "flex scroll-mt-24 flex-col gap-1.5")}>
          <Button variant="outline" size="lg" className="h-11 self-start" onClick={signOut} disabled={!!busy}>
            {busy === "out" ? <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none" data-icon="inline-start" /> : <LogOutIcon data-icon="inline-start" />}
            {t.signOut}
          </Button>
          <p className="text-xs text-muted-foreground">{t.signOutHint}</p>
          <label className="mt-1 flex min-h-11 cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" checked={clearDevice} onChange={(e) => setClearDevice(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]" />
            <span className="flex flex-col">
              {t.clearDevice}
              <span className="text-xs text-muted-foreground">{t.clearDeviceHint}</span>
            </span>
          </label>
        </div>

        {/* Danger zone */}
        <div className="flex flex-col gap-3 rounded-2xl border border-destructive/30 p-5">
          <h3 className="flex items-center gap-2 font-semibold text-destructive">
            <AlertTriangleIcon aria-hidden className="size-5" /> {t.danger}
          </h3>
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
        </div>
      </>
    );
  }

  const themeNames: Record<ThemeChoice, string> = { light: t.appearance.light, dark: t.appearance.dark, system: t.appearance.system };

  return (
    <div className="flex flex-col gap-8">
      <ScreenHeader title={t.title} sub={t.sub} />

      <Section id="s-account" title={t.sections.account} icon={UserRoundIcon}>{account}</Section>

      <Section id="s-security" title={t.sections.security} icon={ShieldCheckIcon}>
        <div className={cn(card, "flex items-start gap-3")}>
          <KeyRoundIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
          <div className="flex flex-col gap-1">
            <p className="font-medium">{t.security.title}</p>
            <p className="text-sm text-muted-foreground">{provider ? t.security[provider] : t.security.guest}</p>
          </div>
        </div>
        {passkeys && signedIn && !deleted && <PasskeysCard formatDate={(d) => fmt(d, lang)} />}
      </Section>

      <Section id="s-appearance" title={t.sections.appearance} icon={PaletteIcon}>
        <div className={cn(card, "flex flex-col gap-5")}>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">{t.appearance.theme}</p>
            <Segmented<ThemeChoice> label={t.appearance.theme} value={theme} onPick={setTheme} options={THEMES.map((v) => ({ v, title: themeNames[v] }))} />
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">{t.appearance.language}</p>
            <Segmented<Lang> label={t.appearance.language} value={lang} onPick={setLang} options={LANGS.map((v) => ({ v, lang: v, title: v === "fr" ? "Français" : "English" }))} />
          </div>
        </div>
      </Section>

      <Section id="s-about" title={t.sections.about} icon={InfoIcon}>
        <div className={cn(card, "flex flex-col gap-3 text-sm")}>
          <p className="leading-relaxed">{t.about.text}</p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href="/privacy" className="inline-flex min-h-11 items-center font-medium text-brand underline-offset-4 hover:underline">{t.about.privacy}</Link>
            <span className="text-muted-foreground tabular-nums">{t.about.version(process.env.NEXT_PUBLIC_APP_VERSION ?? "")}</span>
          </div>
        </div>
      </Section>
    </div>
  );
}
