"use client";

import { ArrowUpRightIcon, RouteIcon } from "lucide-react";
import { useLang } from "@/lib/useLang";
import { routeLine } from "@/modules/journey/abroad";
import { EEF_LIST } from "@/modules/journey/countries";
import type { About } from "@/modules/journey/about";
import type { Profile } from "@/modules/journey/timeline";
import { COPY } from "@/app/(tools)/start/start.copy";

/**
 * Why the before-departure steps look the way they do, in one line: "You live in Kenya: you go
 * through Études en France." With a link to the official list. Nothing for students already in France.
 */
export function RouteNote({ profile, about }: { profile: Profile; about: About }) {
  const [lang] = useLang();
  const line = routeLine(profile, about);
  if (!line) return null;
  return (
    <p className="flex gap-2.5 rounded-2xl bg-brand/10 px-4 py-3 text-sm leading-snug">
      <RouteIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
      <span>
        {line[lang]}{" "}
        <a href={EEF_LIST} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-brand underline-offset-4 hover:underline">
          {COPY[lang].preview.routeList}<ArrowUpRightIcon aria-hidden className="size-3.5" />
        </a>
      </span>
    </p>
  );
}
