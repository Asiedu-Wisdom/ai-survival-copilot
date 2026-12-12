"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "./supabase/client";
import { AUTH_CHOICE_KEY } from "./supabase/config";

// Whether this device has already answered "sign in or continue without an account".
// Kept in localStorage and in a cookie: proxy.ts reads the cookie to show the welcome page
// on a first visit without the landing page flashing first.
const CHOICE_KEY = AUTH_CHOICE_KEY;
export type AuthChoice = "guest" | "account";

function setChoiceCookie(choice: AuthChoice) {
  document.cookie = `${CHOICE_KEY}=${choice}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
}

export function rememberAuthChoice(choice: AuthChoice) {
  try { localStorage.setItem(CHOICE_KEY, choice); } catch {}
  setChoiceCookie(choice);
}

/**
 * For visitors from before the welcome page existed: if this device already has a checklist or a
 * past choice but no cookie, set the cookie so they aren't sent to the welcome page again.
 */
export function syncAuthChoiceCookie() {
  try {
    if (document.cookie.split("; ").some((c) => c.startsWith(CHOICE_KEY + "="))) return;
    const stored = localStorage.getItem(CHOICE_KEY);
    if (stored === "guest" || stored === "account") setChoiceCookie(stored);
    else if (localStorage.getItem("sc-timeline-v2")) rememberAuthChoice("guest");
  } catch {}
}
export function getAuthChoice(): AuthChoice | null {
  try {
    const v = localStorage.getItem(CHOICE_KEY);
    return v === "guest" || v === "account" ? v : null;
  } catch {
    return null;
  }
}

/**
 * The signed-in user, kept up to date across sign-in / sign-out.
 * `ready` is false until the first check finishes; `enabled` is false when accounts aren't configured.
 */
export function useUser(): { user: User | null; ready: boolean; enabled: boolean } {
  const supabase = getSupabase();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!supabase);

  useEffect(() => {
    if (!supabase) return;
    // Fires INITIAL_SESSION right away, then on every sign-in, sign-out and token refresh.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  return { user, ready, enabled: !!supabase };
}
