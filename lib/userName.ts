// How the app names a signed-in student: profile icon, menu and Dashboard greeting.
// Pure functions (no React, no Supabase import) so tests can use them.

type Meta = Record<string, unknown> | null | undefined;
export interface NamedUser {
  email?: string | null;
  user_metadata?: Meta;
}

const str = (x: unknown) => (typeof x === "string" && x.trim() ? x.trim() : "");

/** The name chosen in Settings, then the Google name, then the part of the email before the @. */
export function displayName(user: NamedUser | null | undefined): string {
  if (!user) return "";
  const m = user.user_metadata ?? {};
  return str(m.display_name) || str(m.full_name) || str(m.name) || str(user.email?.split("@")[0]);
}

/** First word of the display name, for "Good evening, Wise". */
export function firstName(user: NamedUser | null | undefined): string {
  return displayName(user).split(/\s+/)[0] ?? "";
}

/** The Google picture, if there is one. */
export function avatarUrl(user: NamedUser | null | undefined): string | undefined {
  const m = user?.user_metadata ?? {};
  return str(m.avatar_url) || str(m.picture) || undefined;
}

/** Initial shown in the round profile icon. */
export function initial(user: NamedUser | null | undefined): string {
  return Array.from(displayName(user))[0]?.toUpperCase() ?? "";
}

/** Part of the day for the greeting: before 12, before 18, then evening. */
export function dayPart(hour: number): "morning" | "afternoon" | "evening" {
  return hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
}

/** Longest display name the student can choose in Settings. */
export const MAX_NAME = 60;

/** The display name as saved: spaces trimmed and collapsed, at most 60 characters. Empty clears it. */
export function cleanDisplayName(input: string): string {
  return Array.from(input.replace(/\s+/g, " ").trim()).slice(0, MAX_NAME).join("").trim();
}
