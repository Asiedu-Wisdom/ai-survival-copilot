// Supabase settings. Accounts are optional: without these variables the app works exactly
// as before (checklist saved on the device only) and the sign-in links are hidden.
// NEXT_PUBLIC_* must be written out literally so Next.js can inline them in the browser bundle.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const authEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);

/** Cookie (and localStorage key) set once a visitor has chosen "sign in" or "continue without an account". */
export const AUTH_CHOICE_KEY = "sc-auth-choice";

// Link-preview fetchers (WhatsApp, Facebook, …) and search crawlers must see the real page, not the
// welcome page, so shared links keep their preview. userAgent().isBot catches most; these are extra.
const PREVIEW_BOTS = /whatsapp|facebookexternalhit|facebot|twitterbot|slackbot|telegrambot|linkedinbot|discordbot|skypeuripreview|googlebot|bingbot|applebot|embedly|pinterest|redditbot/i;

/**
 * Whether a page request should go to the welcome page (/login?welcome=1) first.
 * Computers and tablets always see the landing page at /: the welcome choice appears when they
 * enter the app. Phones skip the landing page (see phoneOpensApp), so they get it straight away.
 * /timeline handles it in the browser instead, because shared checklist links carry their data in
 * the #fragment, which the server never sees.
 */
export function shouldShowWelcome(r: { path: string; method: string; hasChoice: boolean; signedIn: boolean; isBot: boolean; isPhone: boolean; ua: string }): boolean {
  if (r.method !== "GET" || r.hasChoice || r.signedIn || r.isBot || PREVIEW_BOTS.test(r.ua)) return false;
  if (r.path === "/" && !r.isPhone) return false;
  // /privacy stays open: Google's app review and visitors must be able to read it directly.
  return !/^\/(login|timeline|privacy|offline)(\/|$)/.test(r.path);
}

/**
 * On a phone, the main address opens the app (Home) instead of the website landing page, so a
 * phone browser feels like the app without installing it. Desktops and bots keep the landing page.
 */
export function phoneOpensApp(r: { path: string; method: string; isPhone: boolean; isBot: boolean; ua: string }): boolean {
  return r.path === "/" && r.method === "GET" && r.isPhone && !r.isBot && !PREVIEW_BOTS.test(r.ua);
}

/** Only same-site paths are allowed as a post-login destination (no open redirects). */
export function safeNext(next: string | null | undefined, fallback = "/start"): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}

/** A Supabase email sign-in code: digits only, 6 by default (the project can set up to 10). */
export function isAuthCode(code: string) {
  return /^\d{6,10}$/.test(code);
}
