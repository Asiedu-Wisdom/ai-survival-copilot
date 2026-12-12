"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CitySelect } from "@/components/CitySelect";
import { AccountLink } from "@/components/AccountLink";
import { syncAuthChoiceCookie } from "@/lib/useUser";
import { TOOLS } from "@/components/landing/content";
import { WelcomeLink } from "@/components/Welcome";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { COPY } from "./SiteHeader.copy";

const ANCHORS = [
  { href: "/#steps", label: { en: "Steps", fr: "Étapes" } },
  { href: "/#scams", label: { en: "Scams", fr: "Arnaques" } },
  { href: "/#ask", label: { en: "Ask", fr: "Questions" } },
];

export function SiteHeader() {
  const pathname = usePathname();
  const landing = pathname === "/";
  const [lang] = useLang();
  const t = COPY[lang];
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  // The header is on every page, so it's where older visitors get the "already chose" cookie.
  useEffect(() => syncAuthChoiceCookie(), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Over the hero the header is transparent with light text; elsewhere it's a frosted bar.
  const overHero = landing && !scrolled && !open;

  // Sign-in and account pages: just the logo, so nothing competes with the form.
  if (pathname === "/login" || pathname === "/account") {
    return (
      <header className="no-print sticky top-0 z-40 border-b border-border bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-[max(1rem,env(safe-area-inset-left))]">
          <Link href="/" className="flex min-h-11 items-center gap-2 font-display text-xl tracking-wide uppercase">
            <span aria-hidden className="inline-block size-3 rotate-45 bg-brand" />
            Survival Copilot
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header
      className={cn(
        "no-print sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition-colors duration-300",
        overHero ? "bg-transparent text-white" : "border-b border-border bg-background/80 text-foreground backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-[max(1rem,env(safe-area-inset-left))]">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-display text-xl tracking-wide uppercase">
          <span aria-hidden className="inline-block size-3 rotate-45 bg-brand" />
          Survival Copilot
        </Link>

        <nav aria-label="Sections" className="hidden items-center gap-1 md:flex standalone:hidden">
          {ANCHORS.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className={cn(
                "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors",
                overHero ? "text-white/80 hover:text-white" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {a.label[lang]}
            </Link>
          ))}
          <Link
            href="/resources"
            className={cn(
              "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors",
              overHero ? "text-white/80 hover:text-white" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.resources}
          </Link>
          <WelcomeLink
            label={t.howItWorks}
            className={cn(
              "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors",
              overHero ? "text-white/80 hover:text-white" : "text-muted-foreground hover:text-foreground",
            )}
          />
        </nav>

        <div className="flex items-center gap-2">
        {/* In the browser the phone menu holds the switch; the installed app has no menu, so it shows here. */}
        <LanguageToggle onDark={overHero} className="hidden md:flex standalone:flex" />
        <div className="flex items-center gap-2 standalone:hidden">
          <AccountLink
            className={cn(
              "hidden rounded-lg px-3 text-sm transition-colors md:inline-flex",
              overHero ? "text-white/80 hover:text-white" : "text-muted-foreground hover:text-foreground",
            )}
          />
          <Link href="/timeline" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 font-semibold")}>
            {t.start}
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
                {TOOLS.map((tool) => (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    onClick={() => setOpen(false)}
                    className={cn("flex min-h-11 items-center text-lg font-medium", pathname === tool.href && "text-brand")}
                  >
                    {tool.label[lang]}
                  </Link>
                ))}
                <WelcomeLink label={t.howItWorks} className="flex min-h-11 items-center text-left text-lg font-medium text-muted-foreground" onClick={() => setOpen(false)} />
              </nav>
              <div className="mt-auto flex flex-col gap-3">
                <LanguageToggle className="self-start" />
                <AccountLink className="text-lg" onNavigate={() => setOpen(false)} />
                <CitySelect />
                <Link href="/timeline" onClick={() => setOpen(false)} className={cn(buttonVariants({ size: "lg" }), "h-12 text-base font-semibold")}>
                  {t.build}
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        </div>
        </div>
      </div>
    </header>
  );
}
