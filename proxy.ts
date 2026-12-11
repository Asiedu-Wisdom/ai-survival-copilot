// Keeps the Supabase login session fresh: on each page request it refreshes an expiring
// access token and writes the new cookies to the response. Does nothing if accounts aren't set up.
// (Next.js 16 renamed middleware.ts to proxy.ts.)
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL, authEnabled } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!authEnabled) return response;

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
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  // Pages only: skip API routes, auth callbacks, Next.js internals and static files.
  matcher: ["/((?!api|auth|_next/static|_next/image|icon.svg|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
