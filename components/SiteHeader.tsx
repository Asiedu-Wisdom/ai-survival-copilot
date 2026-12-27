"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeftIcon, MenuIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CitySelect } from "@/components/CitySelect";
import { AccountLink } from "@/components/AccountLink";
import { ProfileMenu } from "@/components/app/ProfileMenu";
import { APP_NAV, isActive } from "@/components/app/nav";
import { COPY as SHELL } from "@/components/app/shell.copy";
import { syncAuthChoiceCookie, useUser } from "@/lib/useUser";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { COPY } from "./SiteHeader.copy";

const ANCHORS = [
  { href: "/#steps", label: { en: "Steps", fr: "Étapes" } },
  { href: "/#scams", label: { en: "Scams", fr: "Arnaques" } },
  { href: "/#ask", label: { en: "Ask", fr: "Questions" } },
];

/** "Sign in" for guests, the profile icon for signed-in visitors. Before the session is read, the
 *  signed-in mark set in <head> (app/layout.tsx) picks which one to show, so nothing jumps. */
function HeaderAccount({ overHero }: { overHero: boolean }) {
  const [lang] = useLang();
  const t = COPY[lang];
  const { user, ready, enabled } = useUser();
  if (!enabled) return null;
  const signIn = (
    <Link
      href="/login?next=/home"
      className={cn(
        "hidden min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors md:inline-flex",
        overHero ? "text-white/80 hover:text-white" : "text-muted-foreground hover:text-foreground",
        !ready && "md:signed-in:hidden",
      )}
    >
      {t.signIn}
    </Link>
  );
  if (!ready)
    return (
      <>
        <span aria-hidden className="hidden size-11 items-center justify-center md:signed-in:inline-flex"><span className="size-9 rounded-full bg-muted" /></span>
        {signIn}
      </>
    );
  return user ? <ProfileMenu className={cn("hidden md:inline-flex", overHero && "hover:bg-white/10")} /> : signIn;
}

export function SiteHeader() {
  const pathname = usePathname();
  const landing = pathname === "/";
  const [lang] = useLang();
  const t = COPY[lang];
  const nav = SHELL[lang].nav;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  // The header is on every website page, so it's where older visitors get the "already chose" cookie.
  useEffect(() => syncAuthChoiceCookie(), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Over the hero the header is transparent with light text; elsewhere it's a frosted bar.
  const overHero = landing && !scrolled && !open;
  const link = cn(
    "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors",
    overHero ? "text-white/80 hover:text-white" : "text-muted-foreground hover:text-foreground",
  );

  return (
    <header
      className={cn(
        "no-print sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition-colors duration-300",
        overHero ? "bg-transparent text-white" : "border-b border-border bg-background/80 text-foreground backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-[max(1rem,env(safe-area-inset-left))]">
        <div className="flex min-w-0 items-center gap-1">
          {/* Installed app on a phone: the website menu is hidden, so offer the way back into the app. */}
          <Link href="/home" aria-label={t.dashboard} className="-ml-2 hidden size-11 items-center justify-center rounded-lg text-brand app:inline-flex">
            <ChevronLeftIcon aria-hidden className="size-6" />
          </Link>
          <Link href="/" className="flex min-h-11 items-center gap-2 font-display text-lg tracking-wide whitespace-nowrap uppercase sm:text-xl">
            <span aria-hidden className="inline-block size-3 rotate-45 bg-brand" />
            Survival Copilot
          </Link>
        </div>

        <nav aria-label="Sections" className="hidden items-center gap-1 md:flex">
          {ANCHORS.map((a) => (
            <Link key={a.href} href={a.href} className={link}>
              {a.label[lang]}
            </Link>
          ))}
          <Link href="/resources" className={link}>
            {t.resources}
          </Link>
        </nav>

        <div className="flex items-center gap-2 app:hidden">
          <LanguageToggle onDark={overHero} className="hidden md:flex" />
          <HeaderAccount overHero={overHero} />
          {/* Returning visitors (signed in, or a journey on this device) go straight to their dashboard. */}
          <Link href="/start" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 font-semibold returning:hidden")}>
            {t.getStarted}
          </Link>
          <Link href="/home" className={cn(buttonVariants({ size: "lg" }), "hidden h-11 px-5 font-semibold returning:inline-flex")}>
            <span className="sm:hidden">{t.dashboard}</span>
            <span className="hidden sm:inline">{t.openDashboard}</span>
          </Link>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              aria-label={t.openMenu}
              className={cn(
                "inline-flex size-11 items-center justify-center rounded-lg md:hidden",
                overHero ? "text-white hover:bg-white/10" : "hover:bg-muted",
              )}
            >
              <MenuIcon className="size-6" />
            </SheetTrigger>
            <SheetContent>
              <SheetTitle className="font-display text-2xl uppercase">{t.menu}</SheetTitle>
              <nav aria-label="Menu" className="flex flex-col">
                <p className="pt-2 pb-1 text-xs tracking-widest text-muted-foreground uppercase">{landing ? t.onThisPage : t.homePage}</p>
                {ANCHORS.map((a) => (
                  <Link key={a.href} href={a.href} onClick={() => setOpen(false)} className="flex min-h-11 items-center text-lg font-medium">
                    {a.label[lang]}
                  </Link>
                ))}
                <p className="pt-4 pb-1 text-xs tracking-widest text-muted-foreground uppercase">{t.tools}</p>
                {APP_NAV.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn("flex min-h-11 items-center text-lg font-medium", isActive(pathname, item) && "text-brand")}
                  >
                    {nav[item.id]}
                  </Link>
                ))}
              </nav>
              <div className="mt-auto flex flex-col gap-3">
                <LanguageToggle className="self-start" />
                <AccountLink className="text-lg" onNavigate={() => setOpen(false)} />
                <CitySelect />
                <Link href="/start" onClick={() => setOpen(false)} className={cn(buttonVariants({ size: "lg" }), "h-12 text-base font-semibold returning:hidden")}>
                  {t.build}
                </Link>
                <Link href="/home" onClick={() => setOpen(false)} className={cn(buttonVariants({ size: "lg" }), "hidden h-12 text-base font-semibold returning:inline-flex")}>
                  {t.openDashboard}
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
