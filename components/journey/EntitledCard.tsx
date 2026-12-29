"use client";

import Link from "next/link";
import { ArrowUpRightIcon, ChevronRightIcon, HandHeartIcon } from "lucide-react";
import { useLang } from "@/lib/useLang";
import { isSettled } from "@/modules/journey/about";
import type { Journey } from "@/modules/journey/engine";
import { isFinished } from "@/modules/journey/lateness";
import type { Profile } from "@/modules/journey/timeline";
import { COPY } from "@/modules/journey/journey.copy";
import { List } from "@/components/journey/parts";
import { RESOURCES } from "@/data/resources";

/** The cities Linkee hands out parcels in, from its Resources entry. */
const LINKEE_AREAS = RESOURCES.find((r) => r.id === "linkee")?.areas ?? [];
const linkeeIn = (city: Profile["city"]) => LINKEE_AREAS === "all" || LINKEE_AREAS.includes(city);

/**
 * Help a settled student may be missing. The links are general: we say "may" because the app
 * doesn't check who qualifies. Students who haven't settled yet already see these in their steps.
 */
export function entitledItems(profile: Profile, journey: Journey, lang: "en" | "fr") {
  const t = COPY[lang].home.entitled;
  const student = !(profile.nationality !== "eu" && profile.status === "aps");
  const caf = journey.tasks.find((x) => x.id === "caf");
  return [
    student && { id: "meal", label: t.meal, href: "/resources?c=food" },
    student && linkeeIn(profile.city) && { id: "linkee", label: t.linkee, href: "/resources?c=food" },
    caf && !isFinished(caf) && { id: "caf", label: t.caf, href: "/journey/task/caf" },
    { id: "vitale", label: t.vitale, href: "https://www.ameli.fr" },
  ].filter((x): x is { id: string; label: string; href: string } => !!x).slice(0, 4);
}

export function EntitledCard({ profile, journey }: { profile: Profile; journey: Journey }) {
  const [lang] = useLang();
  const t = COPY[lang].home.entitled;
  if (!isSettled(profile)) return null;
  const items = entitledItems(profile, journey, lang);
  if (!items.length) return null;
  return (
    <section aria-labelledby="entitled" className="flex flex-col gap-2">
      <div className="flex flex-col gap-0.5 px-1">
        <h2 id="entitled" className="flex items-center gap-2 text-base font-semibold">
          <HandHeartIcon aria-hidden className="size-4.5 text-brand" />{t.title}
        </h2>
        <p className="text-[13px] text-muted-foreground">{t.hint}</p>
      </div>
      <List>
        {items.map((x) => {
          const external = x.href.startsWith("https://");
          const Icon = external ? ArrowUpRightIcon : ChevronRightIcon;
          const cls = "flex min-h-12 items-center gap-3 px-4 py-2.5 text-[15px] font-medium transition-colors hover:bg-muted/50 active:bg-muted";
          return (
            <li key={x.id}>
              {external ? (
                <a href={x.href} target="_blank" rel="noopener noreferrer" className={cls}><span className="flex-1">{x.label}</span><Icon aria-hidden className="size-4 shrink-0 text-muted-foreground/70" /></a>
              ) : (
                <Link href={x.href} className={cls}><span className="flex-1">{x.label}</span><Icon aria-hidden className="size-4 shrink-0 text-muted-foreground/70" /></Link>
              )}
            </li>
          );
        })}
      </List>
    </section>
  );
}
