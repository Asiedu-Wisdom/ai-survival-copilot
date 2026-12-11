"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, authEnabled } from "./config";

/** The browser Supabase client, or null when accounts aren't configured. */
export function getSupabase(): SupabaseClient | null {
  // createBrowserClient reuses one instance per browser tab, so calling this often is fine.
  return authEnabled ? createBrowserClient(SUPABASE_URL, SUPABASE_KEY) : null;
}
