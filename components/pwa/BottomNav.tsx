"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListChecksIcon, MapPinIcon, MessageCircleQuestionIcon, ShieldAlertIcon, UserRoundIcon } from "lucide-react";
import { useUser } from "@/lib/useUser";
import { cn } from "@/lib/utils";

/** Tab bar for the installed app. Hidden in the browser, where the header and tool tabs do this job. */
export function BottomNav() {
  const pathname = usePathname();
  const { user, enabled } = useUser();
  if (pathname === "/login") return null;

  const tabs = [
    { href: "/timeline", label: "Checklist", Icon: ListChecksIcon },
    { href: "/ask", label: "Ask", Icon: MessageCircleQuestionIcon },
    { href: "/scam", label: "Scam check", Icon: ShieldAlertIcon },
    { href: "/resources", label: "Places", Icon: MapPinIcon },
    ...(enabled ? [{ href: user ? "/account" : "/login?next=/account", label: user ? "Account" : "Sign in", Icon: UserRoundIcon }] : []),
  ];

  return (
    <nav
      aria-label="App"
      className="no-print fixed inset-x-0 bottom-0 z-40 hidden border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md standalone:block"
    >
      <ul className="mx-auto flex h-16 max-w-md items-stretch px-[env(safe-area-inset-left)]">
        {tabs.map(({ href, label, Icon }) => {
          const active = pathname === href.split("?")[0];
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
