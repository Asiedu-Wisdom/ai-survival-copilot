// Keeps the Supabase login session fresh: on each page request it refreshes an expiring
// access token and writes the new cookies to the response. Does nothing if accounts aren't set up.
// (Next.js 16 renamed middleware.ts to proxy.ts.)
import { NextResponse, userAgent, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { AUTH_CHOICE_KEY, SUPABASE_KEY, SUPABASE_URL, authEnabled, phoneOpensApp, shouldShowWelcome } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!authEnabled) {
    // No accounts: no welcome page, but phones still open the app.
    const ua = userAgent(request);
    if (phoneOpensApp({ path: request.nextUrl.pathname, method: request.method, isPhone: ua.device.type === "mobile", isBot: ua.isBot, ua: ua.ua })) {
      const redirect = NextResponse.redirect(new URL("/home", request.url));
      redirect.headers.set("Cache-Control", "private, no-store");
      return redirect;
    }
    return response;
  }

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        // Responses that set auth cookies must never be cached and served to someone else.
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, String(value));
      },
    },
  });

  // Validates the session and triggers the refresh above when needed. Don't put code between
  // createServerClient and this call.
  const { data } = await supabase.auth.getClaims();

  const ua = userAgent(request);
  const path = request.nextUrl.pathname;
  // Phones: the main address opens the app's Home screen (also after the welcome choice).
  const isPhone = ua.device.type === "mobile";
  const openApp = phoneOpensApp({ path, method: request.method, isPhone, isBot: ua.isBot, ua: ua.ua });
  const destination = openApp ? "/home" : path + request.nextUrl.search;

  // First visit: show the welcome page ("sign in or continue without an account") before the app.
  // Computers keep the landing page at /; phones go straight to the app, so they see it first.
  const welcome = shouldShowWelcome({
    path,
    method: request.method,
    hasChoice: request.cookies.has(AUTH_CHOICE_KEY),
    signedIn: !!data?.claims,
    isBot: ua.isBot,
    isPhone,
    ua: ua.ua,
  });
  if (welcome || openApp) {
    const url = request.nextUrl.clone();
    url.pathname = welcome ? "/login" : "/home";
    url.search = welcome ? `?welcome=1&next=${encodeURIComponent(destination)}` : "";
    const redirect = NextResponse.redirect(url);
    // Keep any refreshed session cookies, and never let a CDN cache this per-visitor redirect.
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }
  return response;
}

export const config = {
  // Pages only: skip API routes, auth callbacks, Next.js internals and static files (images, the demo clip).
  matcher: ["/((?!api|auth|_next/static|_next/image|icon.svg|favicon.ico|sw.js|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|svg|webp|ico|mp4|webm)$).*)"],
};
