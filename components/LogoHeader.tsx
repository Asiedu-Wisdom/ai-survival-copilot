"use client";

import { useEffect } from "react";
import Link from "next/link";
import { syncAuthChoiceCookie } from "@/lib/useUser";

/** Sign-in and account pages: just the logo, so nothing competes with the form. */
export function LogoHeader() {
  // Older visitors get the "already chose" cookie here too (the site header does the same).
  useEffect(() => syncAuthChoiceCookie(), []);
  return (
    <header className="no-print sticky top-0 z-40 border-b border-border bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center px-[max(1rem,env(safe-area-inset-left))]">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 text-[17px] font-semibold tracking-tight">
          <span aria-hidden className="inline-block size-3 rotate-45 bg-brand" />
          Survival Copilot
        </Link>
      </div>
    </header>
  );
}
