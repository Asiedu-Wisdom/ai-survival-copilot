// Passkeys (Supabase Auth, WebAuthn). Off unless NEXT_PUBLIC_PASSKEYS_ENABLED=1 AND the browser has
// PublicKeyCredential. The Supabase project must also have passkeys turned on (see README).
// A passkey only signs you in to your account: it doesn't lock the app or the data on this device.

/** The build-time switch. Next.js inlines NEXT_PUBLIC_ values, so read it with the literal name. */
export function passkeysSwitchedOn(value: string | undefined = process.env.NEXT_PUBLIC_PASSKEYS_ENABLED): boolean {
  return value === "1" || value === "true";
}

/** The browser can do WebAuthn at all (old browsers, some in-app webviews can't). */
export function browserSupportsPasskeys(w: { PublicKeyCredential?: unknown } | undefined = typeof window === "undefined" ? undefined : window): boolean {
  return !!w && typeof w.PublicKeyCredential === "function";
}

export type PasskeyErrorKind = "cancelled" | "exists" | "tooMany" | "failed";

type ErrorLike = { name?: unknown; code?: unknown; cause?: unknown } | null | undefined;

/**
 * Sort an error from registerPasskey / signInWithPasskey:
 * - "cancelled": the person closed the browser's prompt (or it timed out, or another prompt replaced it).
 *   The page says nothing.
 * - "exists": this device already holds a passkey for the account.
 * - "tooMany": the account has the most passkeys Supabase allows.
 * - "failed": anything else; the page suggests the email code.
 *
 * Browsers report a closed prompt as NotAllowedError, which supabase-js passes through in `cause`
 * (code ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY); an aborted ceremony is ERROR_CEREMONY_ABORTED / AbortError.
 */
export function passkeyErrorKind(error: unknown): PasskeyErrorKind {
  const e = error as ErrorLike;
  if (!e) return "failed";
  const cause = (typeof e.cause === "object" ? e.cause : null) as ErrorLike;
  const names = [e.name, cause?.name];
  const codes = [e.code, cause?.code];
  if (codes.includes("ERROR_CEREMONY_ABORTED") || names.includes("NotAllowedError") || names.includes("AbortError")) return "cancelled";
  if (codes.includes("ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") || codes.includes("webauthn_credential_exists") || names.includes("InvalidStateError")) return "exists";
  if (codes.includes("too_many_passkeys")) return "tooMany";
  return "failed";
}

/** Longest passkey name Supabase accepts. */
export const MAX_PASSKEY_NAME = 120;

export function cleanPasskeyName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_PASSKEY_NAME);
}
