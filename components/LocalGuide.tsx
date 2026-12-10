"use client";

import { ChevronDownIcon, MapPinIcon } from "lucide-react";
import { CITIES, type CityId } from "@/lib/cities";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

// Inline links: vertical padding enlarges the tap area to 44px without breaking the sentence.
const linkCls = "py-3.5 underline underline-offset-2";

export function LocalGuide({ city, lang }: { city: CityId; lang: "en" | "fr" }) {
  const c = CITIES[city];
  const fr = lang === "fr";
  const title = `${fr ? "Guide local" : "Local guide"}${city === "other" ? "" : `: ${c.name}`}`;
  return (
    <Card size="sm" className="rounded-2xl">
      <CardContent>
        <Collapsible>
          <CollapsibleTrigger className="group flex min-h-11 w-full items-center justify-between gap-2 text-left font-medium">
            <span className="flex items-center gap-2"><MapPinIcon aria-hidden className="size-4 text-brand" />{title}</span>
            <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-data-[panel-open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2 text-sm">
            {city === "other" ? (
              <p className="text-muted-foreground">
                {fr
                  ? "Choisissez votre ville en haut de la page pour voir les infos locales. Sinon, contactez la préfecture, le Crous et la CAF de votre département."
                  : "Pick your city at the top of the page for local info. Otherwise, contact your département's préfecture, Crous and CAF."}
              </p>
            ) : (
              <>
                <ul className="flex list-disc flex-col gap-1 pl-5">
                  <li><span className="font-medium">Préfecture:</span> <a className={linkCls} href={c.prefecture.url} target="_blank" rel="noopener noreferrer">{c.prefecture.name}</a></li>
                  <li><span className="font-medium">Crous:</span> <a className={linkCls} href={c.crous.url} target="_blank" rel="noopener noreferrer">{c.crous.name}</a></li>
                  <li><span className="font-medium">CAF:</span> <a className={linkCls} href="https://www.caf.fr" target="_blank" rel="noopener noreferrer">{c.caf}</a></li>
                  <li><span className="font-medium">{fr ? "Transports" : "Transport"}:</span> <a className={linkCls} href={c.transport.url} target="_blank" rel="noopener noreferrer">{c.transport.network}</a>. {c.transport.studentPass[lang]}</li>
                  {c.tips.map((t, i) => <li key={i}>{t[lang]}</li>)}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">
                  {fr ? `Vérifié le ${c.lastChecked}. Les infos locales peuvent changer : vérifiez le site officiel.` : `Checked ${c.lastChecked}. Local details can change: check the official site.`}
                </p>
              </>
            )}
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
