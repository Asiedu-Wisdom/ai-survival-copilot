"use client";

import { useEffect, useMemo, useState } from "react";
import {
  STATUS_LABELS, buildTimeline, googleCalendarUrl, isLocked,
  type Housing, type Nationality, type Profile, type Status, type Task,
} from "@/lib/timeline";
import { decodeState, encodeState } from "@/lib/share";
import { CITIES, CITY_IDS, type CityId } from "@/lib/cities";
import { getStoredCity, setStoredCity, useCity } from "@/lib/useCity";
import { LocalGuide } from "@/components/LocalGuide";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAuthChoice, useUser } from "@/lib/useUser";
import { getSupabase } from "@/lib/supabase/client";
import { chooseSource, cleanDocs, type RemoteChecklist } from "@/lib/checklistSync";
import {
  AlertTriangleIcon, CalendarPlusIcon, CheckIcon, ChevronDownIcon, FileTextIcon, LinkIcon, ListChecksIcon, LockIcon, PencilIcon, PrinterIcon,
} from "lucide-react";
import { ToolHeading } from "@/components/ToolHeading";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

const today = new Date().toISOString().slice(0, 10);
const STORAGE_KEY = "sc-timeline-v2";
const DOCS_KEY = "sc-docs";
const UPDATED_KEY = "sc-timeline-updated";

const T = {
  en: {
    title: "My personal checklist",
    setupTitle: "Let's build your checklist",
    setupSub: "4 quick questions. Your answers stay on this device (and in your account, if you sign in).",
    step: "Step",
    next: "Next",
    back: "Back",
    build: "Build my checklist",
    edit: "Edit my situation",
    q1: "Where do you live, and what's your nationality?",
    city: "City",
    nationality: "Nationality",
    nat: { eu: "EU / EEA / Swiss", algerian: "Algerian", ghanaian: "Ghanaian", other: "Other non-EU" } as Record<Nationality, string>,
    q2: "Which visa or residence permit do you have?",
    q3: "Housing and bank",
    housing: "Housing right now",
    h: { crous: "CROUS residence", private: "Private rental / colocation", homestay: "Hosted / homestay", none: "No housing yet" } as Record<Housing, string>,
    bank: "Do you have a French bank account?",
    yes: "Yes",
    no: "No",
    q4: "Key dates",
    arrival: "Arrival date in France",
    arrivalRenewal: "Today's date (we plan from today)",
    expiry: "End date of your visa / permit",
    expiryHint: "Printed on your visa or card. Used for renewal deadlines.",
    sch: "I have a Crous scholarship",
    recommended: "Do by",
    deadline: "Legal deadline",
    overdue: "overdue",
    saved: "Saved on this device",
    savedAccount: "Saved to your account",
    savingAccount: "Saving…",
    syncError: "Saved on this device only (account sync failed)",
    signInToSync: "Sign in to use it on all your devices",
    calAll: "Calendar",
    calAllLong: "Add all tasks to my calendar",
    calHint: "iPhone: tap “Add All”. Android/Google: use the Google link on each task.",
    share: "Save link",
    shareLong: "Save my checklist link",
    shareHint: "Open the link on any phone or computer to get your checklist back.",
    copied: "Link copied. Paste it in WhatsApp “Notes to self” or your notes app.",
    pdf: "PDF",
    pdfLong: "Save as PDF",
    google: "Google Calendar",
    ics: "Apple / Outlook",
    official: "Official site",
    todo: "To do",
    doneTitle: "Done",
    locked: "First complete:",
    docs: "Required documents",
    badge: { done: "Done", locked: "Locked", urgent: "Important", todo: "To do" },
    arrived: "Arrived",
    progress: (d: number, n: number) => `${d} of ${n} done`,
    made: "Made with Survival Copilot on",
  },
  fr: {
    title: "Ma checklist personnelle",
    setupTitle: "Créons votre checklist",
    setupSub: "4 questions rapides. Vos réponses restent sur cet appareil (et dans votre compte si vous êtes connecté·e).",
    step: "Étape",
    next: "Suivant",
    back: "Retour",
    build: "Créer ma checklist",
    edit: "Modifier ma situation",
    q1: "Où habitez-vous et quelle est votre nationalité ?",
    city: "Ville",
    nationality: "Nationalité",
    nat: { eu: "UE / EEE / Suisse", algerian: "Algérienne", ghanaian: "Ghanéenne", other: "Autre (hors UE)" } as Record<Nationality, string>,
    q2: "Quel visa ou titre de séjour avez-vous ?",
    q3: "Logement et banque",
    housing: "Logement actuel",
    h: { crous: "Résidence CROUS", private: "Location privée / colocation", homestay: "Hébergé(e) chez quelqu'un", none: "Pas encore de logement" } as Record<Housing, string>,
    bank: "Avez-vous un compte bancaire français ?",
    yes: "Oui",
    no: "Non",
    q4: "Dates clés",
    arrival: "Date d'arrivée en France",
    arrivalRenewal: "Date du jour (on planifie à partir d'aujourd'hui)",
    expiry: "Date de fin de votre visa / titre",
    expiryHint: "Indiquée sur votre visa ou votre carte. Sert aux délais de renouvellement.",
    sch: "J'ai une bourse Crous",
    recommended: "À faire avant le",
    deadline: "Délai légal",
    overdue: "en retard",
    saved: "Enregistré sur cet appareil",
    savedAccount: "Enregistré dans votre compte",
    savingAccount: "Enregistrement…",
    syncError: "Enregistré sur cet appareil seulement (synchronisation échouée)",
    signInToSync: "Connectez-vous pour la retrouver sur tous vos appareils",
    calAll: "Agenda",
    calAllLong: "Tout ajouter à mon agenda",
    calHint: "iPhone : touchez « Tout ajouter ». Android/Google : utilisez le lien Google de chaque tâche.",
    share: "Lien",
    shareLong: "Enregistrer le lien de ma checklist",
    shareHint: "Ouvrez ce lien sur n'importe quel téléphone ou ordinateur pour retrouver votre checklist.",
    copied: "Lien copié. Collez-le dans WhatsApp « Notes perso » ou vos notes.",
    pdf: "PDF",
    pdfLong: "Enregistrer en PDF",
    google: "Google Agenda",
    ics: "Apple / Outlook",
    official: "Site officiel",
    todo: "À faire",
    doneTitle: "Fait",
    locked: "D'abord :",
    docs: "Documents nécessaires",
    badge: { done: "Fait", locked: "Bloqué", urgent: "Important", todo: "À faire" },
    arrived: "Arrivée le",
    progress: (d: number, n: number) => `${d} sur ${n} faits`,
    made: "Créé avec Survival Copilot le",
  },
};

function niceDate(d: string, lang: "en" | "fr") {
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(d + "T00:00:00Z"));
}
function domain(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

const DEFAULT: Profile = {
  city: "lille", nationality: "other", status: "vls-ts-student", housing: "crous",
  hasBank: false, arrivalDate: today, crousScholarship: false,
};

function Choice<V extends string>({ value, options, onChange, name }: { value: V; options: [V, string][]; onChange: (v: V) => void; name: string }) {
  return (
    <div className="flex flex-col gap-2" role="radiogroup" aria-label={name}>
      {options.map(([v, label]) => (
        <Button
          type="button"
          key={v}
          role="radio"
          aria-checked={value === v}
          variant={value === v ? "secondary" : "outline"}
          className={cn("h-auto min-h-11 justify-start py-2.5 text-left whitespace-normal", value === v && "ring-2 ring-primary")}
          onClick={() => onChange(v)}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

export default function TimelinePage() {
  const [lang, setLang] = useState<"en" | "fr">("en");
  const [profile, setProfile] = useState<Profile>(DEFAULT);
  const [done, setDone] = useState<string[]>([]);
  const [docs, setDocs] = useState<Record<string, boolean>>({});
  const [loaded, setLoaded] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [step, setStep] = useState(1);
  const [notice, setNotice] = useState("");
  const [headerCity] = useCity();

  // Restore: a shared link (#s=...) wins over what's stored on this device.
  useEffect(() => {
    const fromLink = decodeState(new URLSearchParams(window.location.hash.slice(1)).get("s"));
    const fromDevice = decodeState(localStorage.getItem(STORAGE_KEY));
    const s = fromLink ?? fromDevice;
    if (s) {
      setProfile(s.profile);
      setDone(s.done);
      setLang(s.lang);
      setOnboarded(true);
      setStoredCity(s.profile.city);
    } else {
      if (navigator.language?.startsWith("fr")) setLang("fr");
      const c = getStoredCity();
      if (c) setProfile((p) => ({ ...p, city: c }));
    }
    try { setDocs(JSON.parse(localStorage.getItem(DOCS_KEY) ?? "{}")); } catch {}
    setLoaded(true);
  }, []);

  // Keep the checklist city in sync with the city picked in the header.
  useEffect(() => {
    if (loaded) setProfile((p) => (p.city === headerCity ? p : { ...p, city: headerCity }));
  }, [headerCity, loaded]);

  const code = useMemo(() => encodeState({ profile, done, lang }), [profile, done, lang]);
  // Save on this device. UPDATED_KEY records when the checklist last really changed here,
  // so account sync can tell which copy is newer.
  useEffect(() => {
    if (!loaded || !onboarded) return;
    if (localStorage.getItem(STORAGE_KEY) !== code) {
      localStorage.setItem(STORAGE_KEY, code);
      localStorage.setItem(UPDATED_KEY, String(Date.now()));
    }
    history.replaceState(null, "", `#s=${code}`);
  }, [code, loaded, onboarded]);
  useEffect(() => {
    if (!loaded) return;
    const json = JSON.stringify(docs);
    if (localStorage.getItem(DOCS_KEY) !== json) {
      localStorage.setItem(DOCS_KEY, json);
      localStorage.setItem(UPDATED_KEY, String(Date.now()));
    }
  }, [docs, loaded]);

  // ---- Account sync (only when signed in) ----
  // On sign-in: keep whichever copy is newer, the account's or this device's. After that,
  // every change is saved to the account (debounced).
  const { user, ready: userReady } = useUser();

  // First visit: offer "sign in or continue without an account" once, before the checklist.
  // Skipped when accounts aren't configured, when signed in, when this device already has a
  // checklist (or a shared link brought one), and after the student has chosen once.
  const router = useRouter();
  const [gateOpen, setGateOpen] = useState(false);
  useEffect(() => {
    if (gateOpen || !loaded || !userReady) return;
    if (!getSupabase() || user || onboarded || getAuthChoice()) {
      setGateOpen(true);
      return;
    }
    router.replace(`/login?next=${encodeURIComponent("/timeline" + window.location.search)}`);
  }, [gateOpen, loaded, userReady, user, onboarded, router]);
  const [syncedFor, setSyncedFor] = useState<string | null>(null);
  useEffect(() => {
    const supabase = getSupabase();
    if (!loaded || !user || !supabase || syncedFor === user.id) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.from("checklists").select("state, docs, updated_at").eq("user_id", user.id).maybeSingle();
      if (cancelled) return;
      if (error) {
        console.warn("checklist sync: couldn't load from account", error.message);
        return; // keep working from the device; retry on next sign-in or reload
      }
      const local = { code: localStorage.getItem(STORAGE_KEY), updated: Number(localStorage.getItem(UPDATED_KEY)) || 0 };
      const remote = data as RemoteChecklist | null;
      const s = remote && chooseSource(local, remote) === "remote" ? decodeState(remote.state) : null;
      if (s && remote) {
        setProfile(s.profile);
        setDone(s.done);
        setLang(s.lang);
        setDocs(cleanDocs(remote.docs));
        setOnboarded(true);
        setStoredCity(s.profile.city);
      }
      setSyncedFor(user.id);
    })();
    return () => { cancelled = true; };
  }, [loaded, user, syncedFor]);

  const [cloud, setCloud] = useState<"idle" | "saving" | "saved" | "error">("idle");
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase || !user || syncedFor !== user.id || !onboarded) return;
    setCloud("saving");
    const timer = setTimeout(async () => {
      const { error } = await supabase
        .from("checklists")
        .upsert({ user_id: user.id, state: code, docs: cleanDocs(docs), updated_at: new Date().toISOString() });
      if (error) console.warn("checklist sync: couldn't save to account", error.message);
      setCloud(error ? "error" : "saved");
    }, 800);
    return () => clearTimeout(timer);
  }, [code, docs, user, syncedFor, onboarded]);

  // Landing-page links (/timeline?task=<id>) scroll to that task once the checklist is shown.
  const [focusId, setFocusId] = useState<string | null>(null);
  useEffect(() => {
    if (!loaded || !onboarded) return;
    const id = new URLSearchParams(window.location.search).get("task");
    const el = id && document.getElementById(`task-${id}`);
    if (!el) return;
    setFocusId(id);
    el.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    const t = setTimeout(() => setFocusId(null), 2500);
    return () => clearTimeout(t);
  }, [loaded, onboarded]);

  const tasks = useMemo(() => buildTimeline(profile), [profile]);
  const doneSet = useMemo(() => new Set(done), [done]);
  const todo = tasks.filter((x) => !doneSet.has(x.id));
  const finished = tasks.filter((x) => doneSet.has(x.id));
  const byId = useMemo(() => new Map(tasks.map((x) => [x.id, x])), [tasks]);
  const t = T[lang];
  const set = (patch: Partial<Profile>) => setProfile((p) => ({ ...p, ...patch }));
  const eu = profile.nationality === "eu";
  const settled = !eu && (profile.status === "student-renewal" || profile.status === "aps");

  function toggle(id: string, on: boolean) {
    if (on) return setDone((d) => [...new Set([...d, id])]);
    // Un-checking a task also un-checks everything that depended on it.
    const drop = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const task of tasks) if (!drop.has(task.id) && task.dependencies.some((d) => drop.has(d))) { drop.add(task.id); grew = true; }
    }
    setDone((d) => d.filter((x) => !drop.has(x)));
  }

  const calUrl = (id?: string) => `/api/calendar?s=${code}${id ? `&id=${id}` : ""}`;

  async function shareLink() {
    const url = `${window.location.origin}/timeline#s=${code}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: t.title, text: t.shareHint, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNotice(t.copied);
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setNotice(url);
    }
  }

  function finishSetup() {
    if (settled && profile.arrivalDate !== today) set({ arrivalDate: today });
    setStoredCity(profile.city);
    setOnboarded(true);
    window.scrollTo({ top: 0 });
  }

  const langSelect = (
    <select
      className="no-print h-11 rounded-lg border border-input bg-background px-2 text-base"
      value={lang}
      onChange={(e) => setLang(e.target.value as "en" | "fr")}
      aria-label="Language"
    >
      <option value="en">English</option>
      <option value="fr">Français</option>
    </select>
  );
  const fieldCls = "h-11 w-full rounded-lg border border-input bg-background px-3 text-base";

  // Waiting to know whether to show the sign-in choice first: render nothing rather than flash the form.
  if (!gateOpen && !onboarded) return <div aria-busy="true" className="min-h-[60vh]" />;

  // ---------------- Onboarding ----------------
  if (loaded && !onboarded) {
    const steps = eu ? [1, 3, 4] : [1, 2, 3, 4];
    const idx = steps.indexOf(step);
    const go = (d: number) => setStep(steps[Math.min(Math.max(idx + d, 0), steps.length - 1)]);
    return (
      <div className="flex flex-col gap-4">
        <ToolHeading tool="Checklist" icon={ListChecksIcon} title={t.setupTitle} sub={t.setupSub} aside={langSelect} />
        <div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary transition-all" style={{ width: `${((idx + 1) / steps.length) * 100}%` }} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{t.step} {idx + 1}/{steps.length}</p>
        </div>

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>{step === 1 ? t.q1 : step === 2 ? t.q2 : step === 3 ? t.q3 : t.q4}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {step === 1 && (
              <>
                <label className="flex flex-col gap-1 text-sm font-medium">{t.city}
                  <select className={fieldCls} value={profile.city} onChange={(e) => set({ city: e.target.value as CityId })}>
                    {CITY_IDS.map((id) => <option key={id} value={id}>{id === "other" ? (lang === "fr" ? "Autre ville" : "Other city") : CITIES[id].name}</option>)}
                  </select>
                </label>
                <span className="text-sm font-medium">{t.nationality}</span>
                <Choice name={t.nationality} value={profile.nationality} onChange={(v) => set({ nationality: v })}
                  options={(["ghanaian", "other", "algerian", "eu"] as Nationality[]).map((n) => [n, t.nat[n]])} />
              </>
            )}

            {step === 2 && (
              <Choice name={t.q2} value={profile.status} onChange={(v) => set({ status: v })}
                options={(Object.keys(STATUS_LABELS) as Status[]).map((st) => [st, STATUS_LABELS[st][lang]])} />
            )}

            {step === 3 && (
              <>
                <span className="text-sm font-medium">{t.housing}</span>
                <Choice name={t.housing} value={profile.housing} onChange={(v) => set({ housing: v })}
                  options={(Object.keys(t.h) as Housing[]).map((h) => [h, t.h[h]])} />
                <span className="text-sm font-medium">{t.bank}</span>
                <Choice name={t.bank} value={profile.hasBank ? "yes" : "no"} onChange={(v) => set({ hasBank: v === "yes" })}
                  options={[["yes", t.yes], ["no", t.no]]} />
              </>
            )}

            {step === 4 && (
              <>
                {!settled && (
                  <label className="flex flex-col gap-1 text-sm font-medium">{t.arrival}
                    <input className={fieldCls} type="date" value={profile.arrivalDate} onChange={(e) => set({ arrivalDate: e.target.value || today })} />
                  </label>
                )}
                {!eu && (
                  <label className="flex flex-col gap-1 text-sm font-medium">{t.expiry}
                    <input className={fieldCls} type="date" value={profile.permitExpiry ?? ""} onChange={(e) => set({ permitExpiry: e.target.value || undefined })} />
                    <span className="text-xs font-normal text-muted-foreground">{t.expiryHint}</span>
                  </label>
                )}
                {(eu || profile.status === "vls-ts-student" || profile.status === "student-renewal") && (
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={profile.crousScholarship} onCheckedChange={(c) => set({ crousScholarship: c === true })} />
                    {t.sch}
                  </label>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-2">
          {idx > 0 && <Button variant="outline" size="lg" className="h-11 flex-1" onClick={() => go(-1)}>{t.back}</Button>}
          {idx < steps.length - 1
            ? <Button size="lg" className="h-11 flex-1" onClick={() => go(1)}>{t.next}</Button>
            : <Button size="lg" className="h-11 flex-1" onClick={finishSetup}>{t.build}</Button>}
        </div>
      </div>
    );
  }

  // ---------------- Checklist ----------------
  const summary = [
    settled ? STATUS_LABELS[profile.status][lang] : `${t.arrived} ${niceDate(profile.arrivalDate || today, lang)}`,
    t.nat[profile.nationality],
    CITIES[profile.city].name,
    t.h[profile.housing],
  ].join(" · ");

  const statusBadge = (isDone: boolean, locked: boolean, late: boolean, urgent?: boolean) => {
    if (isDone) return <Badge variant="secondary"><CheckIcon aria-hidden />{t.badge.done}</Badge>;
    if (locked) return <Badge variant="outline"><LockIcon aria-hidden />{t.badge.locked}</Badge>;
    if (late) return <Badge variant="destructive"><AlertTriangleIcon aria-hidden />{t.overdue}</Badge>;
    if (urgent) return <Badge>{t.badge.urgent}</Badge>;
    return <Badge variant="outline">{t.badge.todo}</Badge>;
  };

  const renderTask = (task: Task) => {
    const isDone = doneSet.has(task.id);
    const locked = !isDone && isLocked(task, doneSet);
    const late = !isDone && (task.hardDeadline ?? task.due) < today;
    const docDone = task.documents.filter((d) => docs[`${task.id}:${d.id}`]).length;
    return (
      <Card key={task.id} id={`task-${task.id}`} size="sm" className={cn("scroll-mt-24 rounded-2xl transition-shadow", locked && "bg-muted/50 opacity-60", isDone && "opacity-70", focusId === task.id && "ring-2 ring-brand")}>
        <CardContent className="flex items-start gap-3">
          <Checkbox
            className="mt-0.5 size-6 rounded-md after:-inset-2.5 [&_svg]:size-4!"
            checked={isDone}
            disabled={locked}
            onCheckedChange={(c) => toggle(task.id, c === true)}
            aria-label={task.title[lang]}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-start justify-between gap-2">
              <span className={cn("font-medium leading-snug", isDone && "line-through")}>{task.title[lang]}</span>
              <span className="shrink-0">{statusBadge(isDone, locked, late, task.urgent)}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {t.recommended} {niceDate(task.due, lang)}
              {task.hardDeadline && <> · <span className="font-medium text-destructive">{t.deadline}: {niceDate(task.hardDeadline, lang)}</span></>}
            </p>
            {locked && (
              <p className="flex items-start gap-1 text-xs text-muted-foreground"><LockIcon aria-hidden className="mt-px size-3.5 shrink-0" /><span>{t.locked} {task.dependencies.filter((d) => !doneSet.has(d)).map((d) => byId.get(d)?.title[lang]).join(", ")}</span></p>
            )}
            <p className="text-sm text-muted-foreground">{task.detail[lang]}</p>
            {task.documents.length > 0 && (
              <Collapsible className="no-print">
                <CollapsibleTrigger className="group flex min-h-11 items-center gap-1.5 text-sm font-medium">
                  <FileTextIcon aria-hidden className="size-4 text-muted-foreground" /> {t.docs} ({docDone}/{task.documents.length})
                  <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-data-[panel-open]:rotate-180" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <ul className="flex flex-col pb-1">
                    {task.documents.map((d) => {
                      const key = `${task.id}:${d.id}`;
                      return (
                        <li key={key}>
                          <label className="flex min-h-11 items-center gap-3 text-sm">
                            <Checkbox className="size-5 rounded-md" checked={!!docs[key]} onCheckedChange={(c) => setDocs((s) => ({ ...s, [key]: c === true }))} />
                            <span className={cn(docs[key] && "text-muted-foreground line-through")}>{d.label[lang]}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </CollapsibleContent>
              </Collapsible>
            )}
            <div className="flex flex-wrap items-center gap-x-4 text-sm">
              <a className="src inline-flex min-h-11 items-center underline underline-offset-2" href={task.link} target="_blank" rel="noopener noreferrer">{t.official}: {domain(task.link)}</a>
              {!isDone && (
                <span className="no-print flex flex-wrap gap-x-4">
                  <a className="inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-2" href={googleCalendarUrl(task, lang)} target="_blank" rel="noopener noreferrer">+ {t.google}</a>
                  <a className="inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-2" href={calUrl(task.id)}>+ {t.ics}</a>
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <ToolHeading tool="Checklist" icon={ListChecksIcon} title={t.title} sub={<p>{summary}</p>} aside={langSelect} />
      <p className="no-print flex flex-wrap items-center gap-x-4 text-sm">
        {loaded && (
          <span role="status" className={cn("inline-flex items-center gap-1 font-medium", cloud === "error" ? "text-amber-700 dark:text-amber-300" : "text-green-700 dark:text-green-400")}>
            {cloud === "error" ? <AlertTriangleIcon aria-hidden className="size-4" /> : <CheckIcon aria-hidden className="size-4" />}
            {!user ? t.saved : cloud === "error" ? t.syncError : cloud === "saving" ? t.savingAccount : t.savedAccount}
          </span>
        )}
        {loaded && !user && getSupabase() && (
          <Link href="/login?next=/timeline" className="inline-flex min-h-11 items-center font-medium text-brand underline-offset-4 hover:underline">
            {t.signInToSync}
          </Link>
        )}
        <Button variant="link" className="h-11 px-0" onClick={() => { setStep(1); setOnboarded(false); }}>
          <PencilIcon data-icon="inline-start" />{t.edit}
        </Button>
      </p>

      <div className="flex flex-col gap-2 rounded-2xl border border-border p-4">
        <p className="flex items-baseline justify-between text-sm font-medium">
          <span>{t.progress(finished.length, tasks.length)}</span>
          <span className="font-display text-2xl leading-none text-brand">{tasks.length ? Math.round((finished.length / tasks.length) * 100) : 0}%</span>
        </p>
        <Progress value={tasks.length ? (finished.length / tasks.length) * 100 : 0} aria-label={t.progress(finished.length, tasks.length)} />
      </div>

      <div className="no-print grid grid-cols-3 gap-2">
        <a className={cn(buttonVariants({ variant: "outline" }), "h-11 text-xs sm:text-sm")} href={calUrl()} title={t.calAllLong} aria-label={t.calAllLong}>
          <CalendarPlusIcon data-icon="inline-start" />{t.calAll}
        </a>
        <Button variant="outline" className="h-11 text-xs sm:text-sm" onClick={shareLink} title={t.shareLong} aria-label={t.shareLong}>
          <LinkIcon data-icon="inline-start" />{t.share}
        </Button>
        <Button variant="outline" className="h-11 text-xs sm:text-sm" onClick={() => window.print()} title={t.pdfLong} aria-label={t.pdfLong}>
          <PrinterIcon data-icon="inline-start" />{t.pdf}
        </Button>
      </div>
      <p className="no-print text-xs text-muted-foreground">{t.calHint}</p>
      {notice && <p className="no-print rounded-lg border border-border bg-muted px-3 py-2 text-sm break-all">{notice}</p>}

      <div className="no-print"><LocalGuide city={profile.city} lang={lang} /></div>

      <h2 className="mt-2 font-semibold">{t.todo} ({todo.length})</h2>
      <div className="flex flex-col gap-2">{todo.map(renderTask)}</div>

      {finished.length > 0 && (
        <>
          <h2 className="mt-2 font-semibold">{t.doneTitle} ({finished.length})</h2>
          <div className="flex flex-col gap-2">{finished.map(renderTask)}</div>
        </>
      )}

      <p className="print-only text-xs text-muted-foreground">{t.made} {niceDate(today, lang)}</p>
    </div>
  );
}
