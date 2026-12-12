"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import {
  CheckIcon, ClipboardListIcon, MessageCircleQuestionIcon, ShieldAlertIcon, ShoppingBasketIcon, SoupIcon, XIcon, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SEEN_KEY = "sc-welcome-seen";
const OPEN_EVENT = "sc-welcome-open";

/** Opens the welcome screen again (menu and footer "How it works"). */
export function openWelcome() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

type Lang = "en" | "fr";
const CHOICES: { href: string; icon: LucideIcon; title: Record<Lang, string>; hint: Record<Lang, string> }[] = [
  {
    href: "/timeline",
    icon: ClipboardListIcon,
    title: { en: "Papers & deadlines", fr: "Démarches et délais" },
    hint: { en: "Visa, CVEC, bank, CAF, titre de séjour", fr: "Visa, CVEC, banque, CAF, titre de séjour" },
  },
  {
    href: "/ask",
    icon: MessageCircleQuestionIcon,
    title: { en: "Ask a question", fr: "Poser une question" },
    hint: { en: "In English or French", fr: "En français ou en anglais" },
  },
  {
    href: "/scam",
    icon: ShieldAlertIcon,
    title: { en: "Check a housing offer", fr: "Vérifier une annonce de logement" },
    hint: { en: "Is this landlord a scam?", fr: "Ce propriétaire est-il un arnaqueur ?" },
  },
  {
    href: "/resources?c=food",
    icon: SoupIcon,
    title: { en: "Free food", fr: "Aide alimentaire" },
    hint: { en: "Food parcels, student groceries, €1 Crous meals", fr: "Colis, épiceries solidaires, repas Crous à 1 €" },
  },
  {
    href: "/resources?c=african,budget",
    icon: ShoppingBasketIcon,
    title: { en: "African & budget shops", fr: "Épiceries africaines et petits prix" },
    hint: { en: "Shops and markets, with a map", fr: "Boutiques et marchés, avec une carte" },
  },
];

const T = {
  en: {
    eyebrow: "Welcome",
    title: "What do you need?",
    sub: "Pick one. You can switch any time from the menu.",
    trust: [
      "Answers come from official sites (service-public, CAF, Ameli) and show their sources.",
      "An account is optional. Without one, your checklist and history stay on this phone.",
      "Practical help, not legal advice. Check the official link before you act.",
    ],
    skip: "Skip",
    close: "Close",
  },
  fr: {
    eyebrow: "Bienvenue",
    title: "De quoi avez-vous besoin ?",
    sub: "Choisissez. Vous pouvez changer à tout moment depuis le menu.",
    trust: [
      "Les réponses viennent des sites officiels (service-public, CAF, Ameli) et citent leurs sources.",
      "Le compte est facultatif. Sans compte, votre checklist et votre historique restent sur ce téléphone.",
      "Aide pratique, pas un avis juridique. Vérifiez le lien officiel avant d'agir.",
    ],
    skip: "Passer",
    close: "Fermer",
  },
};

// Pages where the welcome screen would get in the way. On a first visit the sign-in /
// continue-without-account screen (/login) comes first; this opens on the page after it.
const NEVER_ON = ["/login", "/auth", "/account", "/privacy", "/offline"];

/**
 * First-visit welcome: one question, five big choices, each goes straight to the right tool.
 * Shown once per device; skipped when the visitor arrived through a link that already says
 * what they want (a shared checklist or a pre-filled question).
 */
export function Welcome() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const router = useRouter();
  const pathname = usePathname();
  const t = T[lang];
  // A shared checklist or a pre-filled question already says what the visitor wants.
  const arrivedWithIntent = useRef<boolean | null>(null);

  useEffect(() => {
    if (navigator.language?.startsWith("fr")) setLang("fr");
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  // Checked on every page change, not only the first load: after the sign-in screen sends the
  // visitor on (a client-side navigation), the welcome opens on the page they land on.
  useEffect(() => {
    arrivedWithIntent.current ??=
      window.location.hash.startsWith("#s=") || new URLSearchParams(window.location.search).has("q");
    if (arrivedWithIntent.current || NEVER_ON.some((p) => pathname.startsWith(p))) return;
    let seen = true;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      /* storage blocked: don't nag on every page */
    }
    if (!seen) setOpen(true);
  }, [pathname]);

  function close(href?: string) {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* ignore */
    }
    setOpen(false);
    if (href && href !== pathname) router.push(href);
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          lang={lang}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col gap-4 overflow-y-auto rounded-t-3xl bg-background p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-foreground shadow-xl outline-none",
            "sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl",
            "transition-[opacity,translate] duration-200 data-ending-style:translate-y-4 data-ending-style:opacity-0 data-starting-style:translate-y-4 data-starting-style:opacity-0 motion-reduce:transition-none",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold tracking-widest text-brand uppercase">{t.eyebrow}</p>
              <Dialog.Title className="font-display text-3xl leading-none tracking-tight uppercase sm:text-4xl">{t.title}</Dialog.Title>
              <Dialog.Description className="text-sm text-muted-foreground">{t.sub}</Dialog.Description>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <div className="flex rounded-xl border border-border p-0.5" role="group" aria-label="Language / Langue">
                {(["en", "fr"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={lang === l}
                    onClick={() => setLang(l)}
                    className={cn("h-11 min-w-11 rounded-lg px-2 text-xs font-semibold uppercase", lang === l ? "bg-muted text-foreground" : "text-muted-foreground")}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <Dialog.Close aria-label={t.close} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-muted">
                <XIcon className="size-5" />
              </Dialog.Close>
            </div>
          </div>

          <ul className="flex flex-col gap-2">
            {CHOICES.map((c) => (
              <li key={c.href}>
                <button
                  type="button"
                  onClick={() => close(c.href)}
                  className="flex min-h-16 w-full items-center gap-3 rounded-2xl border border-border p-3 text-left transition-colors hover:border-brand hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-brand">
                    <c.icon aria-hidden className="size-5" />
                  </span>
                  <span className="flex flex-col">
                    <span className="font-semibold">{c.title[lang]}</span>
                    <span className="text-xs text-muted-foreground">{c.hint[lang]}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <ul className="flex flex-col gap-1.5 rounded-2xl bg-muted p-3 text-xs text-muted-foreground">
            {t.trust.map((line) => (
              <li key={line} className="flex gap-2">
                <CheckIcon aria-hidden className="mt-px size-3.5 shrink-0 text-brand" />
                {line}
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => close()}
            className="min-h-11 self-center px-4 text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {t.skip}
          </button>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Replays the welcome screen (menu and footer). */
export function WelcomeLink({ className, onClick, label = "How it works / Mode d'emploi" }: { className?: string; onClick?: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        onClick?.();
        openWelcome();
      }}
      className={className}
    >
      {label}
    </button>
  );
}
