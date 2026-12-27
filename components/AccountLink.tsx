"use client";

import Link from "next/link";
import { UserRoundIcon } from "lucide-react";
import { useUser } from "@/lib/useUser";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";

/** "Sign in" or "Account" link for the header. Renders nothing when accounts aren't configured. */
export function AccountLink({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const { user, ready, enabled } = useUser();
  const [lang] = useLang();
  if (!enabled || !ready) return null;
  return (
    <Link href={user ? "/settings" : "/login"} onClick={onNavigate} className={cn("inline-flex min-h-11 items-center gap-1.5 font-medium", className)}>
      <UserRoundIcon aria-hidden className="size-4" />
      {user ? (lang === "fr" ? "Compte" : "Account") : lang === "fr" ? "Connexion" : "Sign in"}
    </Link>
  );
}
