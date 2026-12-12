// Finishes a sign-in that comes back with ?code=… (Google, or an email link opened in the
// same browser that asked for it). Exchanges the code for a session cookie, then goes to `next`.
import { NextResponse } from "next/server";
import { isAuthPKCECodeVerifierMissingError } from "@supabase/supabase-js";
import { createSupabaseServer } from "@/lib/supabase/server";
import { authEnabled, safeNext } from "@/lib/supabase/config";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code");

  let reason = "callback";
  if (authEnabled && code) {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
    console.error("auth callback error", error.message);
    // The email link was opened in another browser or device than the one that asked for it.
    if (isAuthPKCECodeVerifierMissingError(error)) reason = "browser";
  }
  return NextResponse.redirect(new URL(`/login?error=${reason}&next=${encodeURIComponent(next)}`, url.origin));
}
