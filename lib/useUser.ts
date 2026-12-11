"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "./supabase/client";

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
