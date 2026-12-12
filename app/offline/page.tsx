import type { Metadata } from "next";

export const metadata: Metadata = { title: "Offline — Survival Copilot", robots: { index: false } };

/** Shown by the service worker when a page isn't saved on the device and there's no connection. */
export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-start justify-center gap-4 px-[max(1.25rem,env(safe-area-inset-left))] py-12">
      <h1 className="text-3xl font-semibold tracking-tight">You&apos;re offline</h1>
      <p className="text-muted-foreground">
        This page isn&apos;t saved on your device yet. Your checklist works without a connection. Ask and the Scam Checker need one.
      </p>
      <p lang="fr" className="text-sm text-muted-foreground">
        Vous êtes hors ligne. Votre checklist fonctionne sans connexion ; les questions et le vérificateur d&apos;arnaque en ont besoin.
      </p>
      {/* A plain link: a full page load the service worker can answer from its cache. */}
      <a href="/timeline" className="inline-flex h-11 items-center rounded-lg bg-brand px-5 font-semibold text-brand-foreground">
        Open my checklist
      </a>
    </main>
  );
}
