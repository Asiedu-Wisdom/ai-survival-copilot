"use client";

import { useSyncExternalStore } from "react";
import { WifiOffIcon } from "lucide-react";
import { useLang } from "@/lib/useLang";

const subscribe = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

/** A slim notice while the device has no connection. */
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const [lang] = useLang();
  if (online) return null;
  return (
    <p role="status" className="no-print flex items-center justify-center gap-2 bg-amber-100 px-4 py-2 text-center text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100">
      <WifiOffIcon aria-hidden className="size-4 shrink-0" />
      {lang === "fr"
        ? "Vous êtes hors ligne. Votre checklist fonctionne ; les questions et le vérificateur d'arnaque ont besoin d'une connexion."
        : "You're offline. Your checklist still works; Ask and the Scam Checker need a connection."}
    </p>
  );
}
