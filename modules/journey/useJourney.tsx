"use client";

// One copy of the student's journey for every screen (home, journey, task, documents, setup).
// Saved on this device on every change; for signed-in students also in their account
// (V2 tables, see store.ts), keeping whichever copy is newer when they sign in.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import { useUser } from "@/lib/useUser";
import { hasChosenLang, useLang } from "@/lib/useLang";
import { setStoredCity, useCity } from "@/lib/useCity";
import { encodeState, type SavedState } from "@/lib/share";
import { buildJourney, type Journey, type SavedStatus } from "./engine";
import { JOURNEY_KEY, STATE_KEY, readLocal, toSaved, writeLocal, type DocStatus, type JourneyData } from "./local";
import { rowToAbout, rowToProfile } from "./rows";
import type { About } from "./about";
import { loadJourney, migrateFromV1, saveAll } from "./store";
import type { Profile } from "./timeline";

export type CloudState = "local" | "loading" | "saving" | "saved" | "error";

interface JourneyContext {
  /** False until this device's copy has been read. Render nothing journey-specific before. */
  loaded: boolean;
  data: JourneyData;
  /** Null until the student has answered the setup questions. */
  journey: Journey | null;
  user: User | null;
  /** "local" for guests; otherwise the state of the account copy. */
  cloud: CloudState;
  /** Share-link code (profile + statuses) for links and the calendar export. */
  code: string | null;
  /** Saves the profile; with `about`, also the onboarding answers (replacing them). Progress is kept. */
  setProfile: (p: Profile, about?: About) => void;
  setTaskStatus: (id: string, status: SavedStatus, naReason?: string) => void;
  setNote: (id: string, note: string) => void;
  setDocStatus: (docId: string, status: DocStatus) => void;
  /** A shared #s= link: replaces profile and statuses, keeps this device's notes and documents. */
  importSaved: (s: SavedState) => void;
}

const Ctx = createContext<JourneyContext | null>(null);
const EMPTY: JourneyData = { profile: null, progress: {}, docs: {}, about: {} };

export function JourneyProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useLang();
  const [headerCity] = useCity();
  const { user, ready: userReady } = useUser();
  const [data, setData] = useState<JourneyData>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [cloud, setCloud] = useState<CloudState>("local");
  const [syncedFor, setSyncedFor] = useState<string | null>(null);
  /** Set when the student changes something, so it is saved; loading a copy doesn't set it. */
  const changed = useRef(false);
  const adoptLang = useCallback((l: "en" | "fr" | null) => { if (l && !hasChosenLang()) setLang(l); }, [setLang]);

  // Read this device's copy.
  useEffect(() => {
    const local = readLocal(localStorage);
    setData({ profile: local.profile, progress: local.progress, docs: local.docs, about: local.about });
    adoptLang(local.lang);
    if (local.profile) setStoredCity(local.profile.city);
    setLoaded(true);
  }, [adoptLang]);

  const update = useCallback((fn: (d: JourneyData) => JourneyData) => {
    changed.current = true;
    setData(fn);
  }, []);

  // The city picked in the header is the journey's city too.
  useEffect(() => {
    if (loaded && data.profile && data.profile.city !== headerCity) update((d) => (d.profile ? { ...d, profile: { ...d.profile, city: headerCity } } : d));
  }, [headerCity, loaded, data.profile, update]);

  // Save on this device after each change. Only a change to the journey saves it: a language switch
  // (which other tabs also receive) must not write this tab's copy over a newer one.
  const langRef = useRef(lang);
  langRef.current = lang;
  useEffect(() => {
    if (loaded && changed.current) writeLocal(localStorage, data, langRef.current, Date.now());
  }, [data, loaded]);

  // Another tab changed or cleared the journey: use that copy instead of this tab's older one.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.storageArea !== localStorage || (e.key !== null && e.key !== STATE_KEY && e.key !== JOURNEY_KEY)) return;
      const local = readLocal(localStorage);
      changed.current = false;
      setData({ profile: local.profile, progress: local.progress, docs: local.docs, about: local.about });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Signed in: copy the V1 checklist across once, then keep the newer of the two copies.
  useEffect(() => {
    const db = getSupabase();
    if (!loaded || !userReady) return;
    if (!db || !user) {
      setCloud("local");
      setSyncedFor(null);
      return;
    }
    if (syncedFor === user.id) return;
    let cancelled = false;
    setCloud("loading");
    (async () => {
      const migrated = await migrateFromV1(db, user.id);
      if (!migrated.ok) console.warn("journey: couldn't copy the V1 checklist", migrated.error);
      const remote = await loadJourney(db, user.id);
      if (cancelled) return;
      if (!remote.ok) {
        console.warn("journey: couldn't load from account", remote.error);
        setCloud("error");
        setSyncedFor(user.id);
        return;
      }
      const local = readLocal(localStorage);
      const remoteProfile = rowToProfile(remote.data.profile);
      if (remoteProfile && (!local.profile || remote.data.updatedAt >= local.updated)) {
        // "Guessed" flags live only on the device: keep this device's.
        const next = { profile: remoteProfile, progress: remote.data.progress, docs: remote.data.docs, about: { ...rowToAbout(remote.data.profile), guessed: local.about?.guessed } };
        const remoteLang = remote.data.profile?.language === "fr" ? "fr" : remote.data.profile?.language === "en" ? "en" : null;
        changed.current = false;
        setData(next);
        writeLocal(localStorage, next, remoteLang ?? lang, remote.data.updatedAt || Date.now());
        adoptLang(remoteLang);
        setStoredCity(remoteProfile.city);
        setCloud("saved");
      } else if (local.profile) {
        const res = await saveAll(db, user.id, { profile: local.profile, progress: local.progress, docs: local.docs, about: local.about }, local.lang ?? lang);
        if (cancelled) return;
        if (!res.ok) console.warn("journey: couldn't save to account", res.error);
        setCloud(res.ok ? "saved" : "error");
      } else {
        setCloud("saved");
      }
      setSyncedFor(user.id);
    })();
    return () => { cancelled = true; };
  }, [loaded, userReady, user, syncedFor, lang, adoptLang]);

  // Signed in: save each change to the account, a moment after the last one.
  useEffect(() => {
    const db = getSupabase();
    if (!db || !user || syncedFor !== user.id || !changed.current || !data.profile) return;
    setCloud("saving");
    const timer = setTimeout(async () => {
      const res = await saveAll(db, user.id, data, langRef.current);
      if (!res.ok) console.warn("journey: couldn't save to account", res.error);
      setCloud(res.ok ? "saved" : "error");
    }, 800);
    return () => clearTimeout(timer);
  }, [data, user, syncedFor]);

  // Today's date matters for yearly steps (CVEC, tax declaration). Read once per change; a tab left
  // open past midnight catches up at the next change.
  const journey = useMemo(() => (data.profile ? buildJourney(data.profile, data.progress, new Date().toISOString().slice(0, 10), data.about) : null), [data.profile, data.progress, data.about]);
  const code = useMemo(() => (data.profile ? encodeState(toSaved(data.profile, data.progress, lang, data.about)) : null), [data.profile, data.progress, lang, data.about]);

  // Stable actions: pages can list them as effect dependencies without re-running.
  const setProfile = useCallback((profile: Profile, about?: About) => {
    setStoredCity(profile.city);
    update((d) => ({ ...d, profile, ...(about ? { about } : {}) }));
  }, [update]);
  const setTaskStatus = useCallback((id: string, status: SavedStatus, naReason?: string) =>
    update((d) => {
      const prev = d.progress[id];
      const next = { ...prev, status } as JourneyData["progress"][string];
      // A new time on every tick: re-ticking a yearly step (a CVEC tick from last year) must count for this year.
      if (status === "done") next.completedAt = new Date().toISOString();
      else delete next.completedAt;
      if (status === "not_applicable" && naReason !== undefined) next.naReason = naReason.slice(0, 200);
      if (status !== "not_applicable" || !next.naReason) delete next.naReason;
      return { ...d, progress: { ...d.progress, [id]: next } };
    }), [update]);
  const setNote = useCallback((id: string, note: string) =>
    update((d) => {
      const next = { ...(d.progress[id] ?? { status: "not_started" as SavedStatus }), note: note.slice(0, 1000) };
      if (!next.note) delete (next as { note?: string }).note;
      return { ...d, progress: { ...d.progress, [id]: next } };
    }), [update]);
  const setDocStatus = useCallback((docId: string, status: DocStatus) => update((d) => ({ ...d, docs: { ...d.docs, [docId]: status } })), [update]);
  const importSaved = useCallback((s: SavedState) => {
    const local = readLocal(localStorage, s);
    setStoredCity(s.profile.city);
    adoptLang(s.lang);
    update(() => ({ profile: local.profile, progress: local.progress, docs: local.docs }));
  }, [update, adoptLang]);

  const value = useMemo<JourneyContext>(
    () => ({ loaded, data, journey, user, cloud, code, setProfile, setTaskStatus, setNote, setDocStatus, importSaved }),
    [loaded, data, journey, user, cloud, code, setProfile, setTaskStatus, setNote, setDocStatus, importSaved],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useJourney(): JourneyContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useJourney must be used inside <JourneyProvider>");
  return ctx;
}
