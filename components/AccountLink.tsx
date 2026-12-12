"use client";

import Link from "next/link";
import { UserRoundIcon } from "lucide-react";
import { useUser } from "@/lib/useUser";
import { cn } from "@/lib/utils";

/** "Sign in" or "Account" link for the header. Renders nothing when accounts aren't configured. */
export function AccountLink({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const { user, ready, enabled } = useUser();
  if (!enabled || !ready) return null;
  return (
    <Link href={user ? "/account" : "/login"} onClick={onNavigate} className={cn("inline-flex min-h-11 items-center gap-1.5 font-medium", className)}>
      <UserRoundIcon aria-hidden className="size-4" />
      {user ? "Account" : "Sign in"}
    </Link>
  );
}
