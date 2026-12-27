"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CompassIcon, FileTextIcon, LayoutDashboardIcon, MapIcon, MapPinnedIcon, MessageCircleQuestionIcon, ShieldAlertIcon, type LucideIcon } from "lucide-react";
import { CitySelect } from "@/components/CitySelect";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { APP_NAV, isActive, navTabs, pageKey, type NavId, type TabId } from "./nav";
import { ProfileMenu } from "./ProfileMenu";
import { RemindersBell } from "./RemindersBell";
import { COPY } from "./shell.copy";

const NAV_ICONS: Record<NavId, LucideIcon> = {
  home: LayoutDashboardIcon,
  journey: MapIcon,
  documents: FileTextIcon,
  ask: MessageCircleQuestionIcon,
  scam: ShieldAlertIcon,
  resources: MapPinnedIcon,
};
const TAB_ICONS: Record<TabId, LucideIcon> = { ...NAV_ICONS, explore: CompassIcon };

/** The city changes answers on these tools. On the journey screens it's one of the setup answers instead. */
const CITY_PAGES = ["/ask", "/scam", "/resources"];
/** Pages that use the extra width on computers. Others keep a readable text column. */
const WIDE_PAGES = ["/home"];

const pad = "px-[max(1rem,env(safe-area-inset-left))]";

/**
 * The app's logo: a blue diamond and the name in the app's text face. By default it goes to the
 * Dashboard; with `site` it goes to the public home page (the landing page on a computer; phones are
 * sent on to the Dashboard by proxy.ts, so the phone top bar keeps the default).
 */
export function AppLogo({ compact = false, site = false, className }: { compact?: boolean; site?: boolean; className?: string }) {
  const [lang] = useLang();
  return (
    <Link href={site ? "/" : "/home"} aria-label={site ? COPY[lang].siteLabel : COPY[lang].logoLabel} className={cn("flex min-h-11 shrink-0 items-center gap-2.5 font-semibold tracking-tight", className)}>
      <span aria-hidden className="inline-block size-3 rotate-45 bg-brand" />
      {!compact && <span>Survival Copilot</span>}
    </Link>
  );
}

/** Computer: the left sidebar. */
function Sidebar({ pathname }: { pathname: string }) {
  const [lang] = useLang();
  const t = COPY[lang];
  return (
    <aside className="no-print sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-6 border-r border-border bg-muted/30 px-3 pt-4 pb-6 md:flex lg:w-64">
      <AppLogo site className="px-3 text-[17px]" />
      <nav aria-label={t.sidebarLabel}>
        <ul className="flex flex-col gap-0.5">
          {APP_NAV.map((item) => {
            const Icon = NAV_ICONS[item.id];
            const active = isActive(pathname, item);
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                    active ? "bg-brand/10 text-brand" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon aria-hidden className="size-5 shrink-0" strokeWidth={active ? 2.25 : 1.75} />
                  {t.nav[item.id]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}

/** Top bar: page name on the left; language, reminders and profile on the right. */
function TopBar({ pathname }: { pathname: string }) {
  const [lang] = useLang();
  const t = COPY[lang];
  const key = pageKey(pathname);
  const name = key in t.nav ? t.nav[key as NavId] : t.pages[key as keyof typeof t.pages];
  const showCity = CITY_PAGES.includes(pathname);
  return (
    <header className="no-print sticky top-0 z-40 border-b border-border bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className={cn("flex h-14 items-center justify-between gap-2 md:h-16 md:px-6", pad)}>
        <div className="flex min-w-0 items-center gap-1">
          <AppLogo compact className="-ml-1 px-2 md:hidden" />
          <p className="truncate text-base font-semibold md:text-lg">{name}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1 md:gap-2">
          {showCity && <div className="mr-1 hidden lg:block"><CitySelect /></div>}
          <LanguageToggle className="mr-1" />
          <RemindersBell />
          <ProfileMenu className="-mr-1" />
        </div>
      </div>
      {showCity && <div className={cn("border-t border-border py-2 md:px-6 lg:hidden", pad)}><CitySelect /></div>}
    </header>
  );
}

/** Phone: the bottom tab bar. */
function BottomTabs({ pathname }: { pathname: string }) {
  const [lang] = useLang();
  const t = COPY[lang];
  return (
    <nav
      aria-label={t.tabsLabel}
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex h-16 max-w-md items-stretch px-[env(safe-area-inset-left)]">
        {navTabs().map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const active = tab.items.some((i) => isActive(pathname, i));
          return (
            <li key={tab.id} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-brand" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon aria-hidden className="size-6" strokeWidth={active ? 2.25 : 1.75} />
                {t.tabs[tab.id]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The setup questions stay focused: the logo and the language switch, no navigation. */
function FocusedShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="no-print sticky top-0 z-40 border-b border-border bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className={cn("mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 md:h-16", pad)}>
          <AppLogo site />
          <LanguageToggle />
        </div>
      </header>
      <main data-area="app" className={cn("mx-auto max-w-2xl pt-5 pb-16", pad)}>{children}</main>
    </>
  );
}

/** Sidebar + top bar on computers; top bar + bottom tabs on phones. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/start") return <FocusedShell>{children}</FocusedShell>;
  const wide = WIDE_PAGES.includes(pathname);
  return (
    <div className="min-h-dvh md:flex">
      <Sidebar pathname={pathname} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar pathname={pathname} />
        <main
          data-area="app"
          className={cn(
            "mx-auto w-full pt-5 pb-[calc(5rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-16",
            wide ? "max-w-6xl" : "max-w-3xl md:max-w-[52rem]",
            pad,
          )}
        >
          {children}
        </main>
      </div>
      <BottomTabs pathname={pathname} />
    </div>
  );
}
