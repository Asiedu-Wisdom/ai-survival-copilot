"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CompassIcon, HouseIcon, MapIcon, MessageCircleQuestionIcon, UserRoundIcon } from "lucide-react";
import { useUser } from "@/lib/useUser";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";

/** Tab bar for the app look (installed app, and app screens on phones). Hidden on the landing page and on desktop, where the header and tool tabs do this job, and on the sign-in page, to keep it focused. */
export function BottomNav() {
  const pathname = usePathname();
  const { user, enabled } = useUser();
  const [lang] = useLang();
  const fr = lang === "fr";
  if (pathname === "/login") return null;

  // Home · Journey · Ask · Explore · Profile. `match`: sub-pages that keep the tab highlighted.
  const tabs = [
    { href: "/home", label: fr ? "Accueil" : "Home", Icon: HouseIcon, match: [] as string[] },
    { href: "/journey", label: fr ? "Parcours" : "Journey", Icon: MapIcon, match: ["/journey/", "/documents", "/timeline"] },
    { href: "/ask", label: fr ? "Questions" : "Ask", Icon: MessageCircleQuestionIcon, match: [] },
    { href: "/resources", label: fr ? "Explorer" : "Explore", Icon: CompassIcon, match: ["/scam"] },
    ...(enabled ? [{ href: user ? "/account" : "/login?next=/account", label: user ? (fr ? "Profil" : "Profile") : fr ? "Connexion" : "Sign in", Icon: UserRoundIcon, match: [] }] : []),
  ];

  return (
    <nav
      aria-label={fr ? "Navigation de l'application" : "App navigation"}
      className="no-print fixed inset-x-0 bottom-0 z-40 hidden border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md app:block"
    >
      <ul className="mx-auto flex h-16 max-w-md items-stretch px-[env(safe-area-inset-left)]">
        {tabs.map(({ href, label, Icon, match }) => {
          const active = pathname === href.split("?")[0] || match.some((m) => pathname.startsWith(m));
          return (
            <li key={label} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-brand" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon aria-hidden className="size-6" strokeWidth={active ? 2.25 : 1.75} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
