"use client";

import Image from "next/image";
import { CalendarCheckIcon, MessageCircleQuestionIcon, ShieldCheckIcon } from "lucide-react";
import { Photo } from "@/components/Photo";
import { photo } from "@/data/photos";
import type { Lang } from "@/lib/useLang";
import { cn } from "@/lib/utils";

const PANEL = {
  en: {
    kicker: "For international students in France",
    title: <>Your move to France,<br />step by step.</>,
    points: [
      { icon: CalendarCheckIcon, title: "A personal checklist", text: "Visa, housing, bank, CAF, in the right order, with your real deadlines." },
      { icon: MessageCircleQuestionIcon, title: "Answers with sources", text: "Ask in English or French. Every answer links to the official page." },
      { icon: ShieldCheckIcon, title: "Scam checker", text: "Add a screenshot or paste a landlord's message and see the red flags before you pay." },
    ],
    note: "Free · No ads · Your data stays yours",
  },
  fr: {
    kicker: "Pour les étudiants internationaux en France",
    title: <>Votre arrivée en France,<br />étape par étape.</>,
    points: [
      { icon: CalendarCheckIcon, title: "Une checklist personnelle", text: "Visa, logement, banque, CAF, dans le bon ordre, avec vos vraies échéances." },
      { icon: MessageCircleQuestionIcon, title: "Des réponses sourcées", text: "En français ou en anglais. Chaque réponse renvoie au site officiel." },
      { icon: ShieldCheckIcon, title: "Vérificateur d'arnaque", text: "Collez ou faites une capture du message d'un propriétaire et voyez les signaux d'alerte avant de payer." },
    ],
    note: "Gratuit · Sans publicité · Vos données restent les vôtres",
  },
};

/** Split layout for sign-in and account pages: brand panel on large screens, the form on the right. */
export function AuthShell({ lang, children, compactOnMobile = true }: { lang: Lang; children: React.ReactNode; compactOnMobile?: boolean }) {
  const p = PANEL[lang];
  const welcomePhoto = photo("welcome");
  return (
    <main data-area="app" className="grid min-h-[calc(100svh-4rem)] lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel (large screens) */}
      <aside className="relative hidden overflow-hidden bg-[#14193a] text-white lg:flex" aria-hidden={false}>
        {welcomePhoto ? (
          // Not preloaded: this panel is hidden on phones, and a preload would download it there too.
          <Photo photo={welcomePhoto} sizes="(min-width: 1024px) 52vw, 1px" className="opacity-60" />
        ) : (
          <Image src="/hero.jpg" alt="" fill sizes="50vw" className="object-cover object-center opacity-60" preload />
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0b0f26] via-[#0b0f26]/70 to-[#0b0f26]/30" />
        <div className="relative flex w-full flex-col justify-end gap-8 p-12 xl:p-16">
          <div className="flex flex-col gap-4">
            <p className="text-xs font-semibold tracking-widest text-white/70 uppercase">{p.kicker}</p>
            <h2 className="font-display text-5xl leading-[0.95] tracking-tight uppercase xl:text-6xl">{p.title}</h2>
          </div>
          <ul className="flex max-w-md flex-col gap-5">
            {p.points.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
                  <Icon aria-hidden className="size-5" />
                </span>
                <span className="flex flex-col">
                  <span className="font-semibold">{title}</span>
                  <span className="text-sm text-white/75">{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-white/60">{p.note}</p>
        </div>
      </aside>

      {/* Form side */}
      <div className={cn("flex flex-col items-center bg-background px-[max(1.25rem,env(safe-area-inset-left))] py-10 sm:py-16", compactOnMobile ? "justify-start sm:justify-center" : "justify-center")}>
        <div className="flex w-full max-w-[26rem] flex-col gap-8">{children}</div>
      </div>
    </main>
  );
}

/** EN | FR switch shown at the top of the form. */
export function LangSwitch({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <div role="group" aria-label="Language / Langue" className="inline-flex self-end rounded-full border border-border p-0.5 text-xs font-semibold">
      {(["en", "fr"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => onChange(l)}
          className={cn(
            "min-h-9 min-w-11 rounded-full px-3 uppercase transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            lang === l ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function GoogleLogo() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-5">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.6 28.6A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.6l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.7 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}
