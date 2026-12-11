// Supabase settings. Accounts are optional: without these variables the app works exactly
// as before (checklist saved on the device only) and the sign-in links are hidden.
// NEXT_PUBLIC_* must be written out literally so Next.js can inline them in the browser bundle.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const authEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);

/** Only same-site paths are allowed as a post-login destination (no open redirects). */
export function safeNext(next: string | null | undefined, fallback = "/timeline"): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}
