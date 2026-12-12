"use client";

import { useEffect, useRef, useState } from "react";
import { STATUS_LABELS, type Housing, type Nationality, type Profile, type Status } from "@/modules/journey/timeline";
import { decodeState } from "@/lib/share";
import { CITIES, CITY_IDS, type CityId } from "@/lib/cities";
import { getStoredCity, setStoredCity } from "@/lib/useCity";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAuthChoice, useUser } from "@/lib/useUser";
import { getSupabase } from "@/lib/supabase/client";
import { ScreenHeader } from "@/components/journey/parts";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/useLang";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useJourney } from "@/modules/journey/useJourney";
import { T } from "./timeline.copy";

// The setup questions. The journey itself lives at /journey (V2); this page builds or edits the
// profile it is made from, and forwards old checklist links there.
const today = new Date().toISOString().slice(0, 10);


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
  const [lang] = useLang();
  const router = useRouter();
  const { loaded, data, setProfile: saveProfile, importSaved } = useJourney();
  const { user, ready: userReady } = useUser();
  const [profile, setProfile] = useState<Profile>(DEFAULT);
  const [step, setStep] = useState(1);
  const [show, setShow] = useState(false);
  const [editing, setEditing] = useState(false);
  /** Set once this visit has been forwarded or the form shown, so the decision runs only once. */
  const decided = useRef(false);

  // Old links and returning students go to the journey. Shared links (#s=...) carry a checklist
  // in the #fragment, which only the browser sees: import it first.
  useEffect(() => {
    if (!loaded || decided.current) return;
    const params = new URLSearchParams(window.location.search);
    const task = params.get("task");
    const fromLink = decodeState(new URLSearchParams(window.location.hash.slice(1)).get("s"));
    if (fromLink) {
      decided.current = true;
      importSaved(fromLink);
      router.replace(task ? `/journey/task/${encodeURIComponent(task)}` : "/journey");
      return;
    }
    const edit = params.get("edit") === "1";
    if (data.profile && !edit) {
      decided.current = true;
      router.replace(task ? `/journey/task/${encodeURIComponent(task)}` : "/journey");
      return;
    }
    // First visit: offer "sign in or continue without an account" once, before the questions.
    if (!data.profile && !edit) {
      if (!userReady) return;
      if (getSupabase() && !user && !getAuthChoice()) {
        decided.current = true;
        router.replace(`/login?next=${encodeURIComponent("/timeline" + window.location.search)}`);
        return;
      }
    }
    if (data.profile) setProfile(data.profile);
    else {
      const c = getStoredCity();
      if (c) setProfile((p) => ({ ...p, city: c }));
    }
    decided.current = true;
    setEditing(edit && !!data.profile);
    setShow(true);
  }, [loaded, data.profile, userReady, user, importSaved, router]);

  const t = T[lang];
  const set = (patch: Partial<Profile>) => setProfile((p) => ({ ...p, ...patch }));
  const eu = profile.nationality === "eu";
  const settled = !eu && (profile.status === "student-renewal" || profile.status === "aps");

  function finishSetup() {
    const p = settled && profile.arrivalDate !== today ? { ...profile, arrivalDate: today } : profile;
    saveProfile(p);
    setStoredCity(p.city);
    const task = new URLSearchParams(window.location.search).get("task");
    router.push(task ? `/journey/task/${encodeURIComponent(task)}` : editing ? "/journey" : "/home");
  }

  const langSelect = <LanguageToggle className="no-print shrink-0 md:hidden standalone:hidden" />;
  const fieldCls = "h-11 w-full rounded-lg border border-input bg-background px-3 text-base";

  // Waiting to know where to go: render nothing rather than flash the form.
  if (!show) return <div aria-busy="true" className="min-h-[60vh]" />;

  // ---------------- Setup questions ----------------
  {
    const steps = eu ? [1, 3, 4] : [1, 2, 3, 4];
    const idx = steps.indexOf(step);
    const go = (d: number) => setStep(steps[Math.min(Math.max(idx + d, 0), steps.length - 1)]);
    return (
      <div className="flex flex-col gap-4">
        <ScreenHeader title={t.setupTitle} sub={t.setupSub} actions={langSelect} />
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
          {editing && idx === 0 && <Link href="/journey" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 flex-1")}>{t.cancel}</Link>}
          {idx > 0 && <Button variant="outline" size="lg" className="h-11 flex-1" onClick={() => go(-1)}>{t.back}</Button>}
          {idx < steps.length - 1
            ? <Button size="lg" className="h-11 flex-1" onClick={() => go(1)}>{t.next}</Button>
            : <Button size="lg" className="h-11 flex-1" onClick={finishSetup}>{t.build}</Button>}
        </div>
      </div>
    );
  }
}
