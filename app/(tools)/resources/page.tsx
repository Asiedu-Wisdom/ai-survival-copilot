"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ExternalLinkIcon, ListIcon, MailIcon, MapIcon, MapPinIcon, NavigationIcon, ShoppingBasketIcon } from "lucide-react";
import { ToolHeading } from "@/components/ToolHeading";
import { Photo } from "@/components/Photo";
import { photo } from "@/data/photos";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CATEGORIES, CATEGORY_IDS, chainSearches, directionsUrl, hasPin, MAP_CENTERS, resourcesFor, SUGGEST_EMAIL, type ResourceCategory,
} from "@/data/resources";
import { CITIES } from "@/lib/cities";
import { cn } from "@/lib/utils";
import { useCity } from "@/lib/useCity";
import { useLang } from "@/lib/useLang";
import { T } from "./resources.copy";

// Leaflet needs `window`: load the map in the browser only.
const ResourceMap = dynamic(() => import("@/components/ResourceMap").then((m) => m.ResourceMap), {
  ssr: false,
  loading: () => <div className="h-[60svh] w-full animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />,
});

type View = "list" | "map";
const isCategory = (v: string): v is ResourceCategory => (CATEGORY_IDS as string[]).includes(v);

const domain = (url: string) => {
  if (url.startsWith("mailto:")) return url.slice(7);
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
};

export default function ResourcesPage() {
  const [lang] = useLang();
  const [city] = useCity(); // the selector is in the app shell
  const [selected, setSelected] = useState<ResourceCategory[]>([]); // empty = all
  const [view, setView] = useState<View>("list");
  const [focus, setFocus] = useState<{ id: string; n: number } | null>(null);
  const [apple, setApple] = useState(false);
  const t = T[lang];

  // The welcome screen links here as /resources?c=food or ?c=african,world,budget.
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
    if (c) setSelected(c.split(",").filter(isCategory));
    setApple(/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent));
  }, []);

  const forCity = useMemo(() => resourcesFor(city), [city]);
  // Only the categories this city has a place in.
  const available = useMemo(() => CATEGORY_IDS.filter((c) => forCity.some((r) => r.category === c)), [forCity]);

  // A new city: drop chosen categories it has nothing in, and forget the place the map was showing.
  useEffect(() => {
    setSelected((s) => {
      const kept = s.filter((c) => available.includes(c));
      return kept.length === s.length ? s : kept;
    });
    setFocus(null);
  }, [available]);

  const shown = useMemo(() => forCity.filter((r) => !selected.length || selected.includes(r.category)), [forCity, selected]);
  const unpinned = shown.filter((r) => !hasPin(r)).length;
  const toggle = (c: ResourceCategory) => setSelected((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));
  const cityName = CITIES[city].name;

  return (
    <div className="flex flex-col gap-4">
      <ToolHeading
        tool={t.tool}
        icon={ShoppingBasketIcon}
        title={t.title}
        sub={<p>{city === "other" ? t.subOther : t.sub(cityName)}</p>}
      />

      {/* Category filter chips (several can be on at once). */}
      <div className="flex flex-wrap gap-2" role="group" aria-label={lang === "fr" ? "Catégories" : "Categories"}>
        <Button variant={selected.length ? "outline" : "default"} aria-pressed={!selected.length} className="h-11 rounded-full px-4" onClick={() => setSelected([])}>
          {t.all}
        </Button>
        {available.map((c) => {
          const on = selected.includes(c);
          return (
            <Button key={c} variant={on ? "default" : "outline"} aria-pressed={on} className="h-11 rounded-full px-4" onClick={() => toggle(c)}>
              <span aria-hidden className="size-2.5 rounded-full ring-2 ring-white/70" style={{ background: CATEGORIES[c].color }} />
              {CATEGORIES[c].label[lang]}
            </Button>
          );
        })}
      </div>

      {/* List / map toggle */}
      <div className="grid grid-cols-2 rounded-xl border border-border p-1" role="group" aria-label={lang === "fr" ? "Affichage" : "View"}>
        {(["list", "map"] as const).map((v) => {
          const Icon = v === "list" ? ListIcon : MapIcon;
          return (
            <Button key={v} variant={view === v ? "secondary" : "ghost"} aria-pressed={view === v} className="h-11" onClick={() => setView(v)}>
              <Icon data-icon="inline-start" /> {v === "list" ? t.list : t.map}
            </Button>
          );
        })}
      </div>

      {view === "map" && (
        <>
          <ResourceMap places={shown} focus={focus} center={MAP_CENTERS[city]} lang={lang} apple={apple} className="h-[60svh]" />
          {unpinned > 0 && <p className="-mt-2 text-xs text-muted-foreground">{t.notOnMap(unpinned)}</p>}
        </>
      )}

      {view === "list" && (
        <>
          <p className="-mt-1 text-xs text-muted-foreground">{t.note}</p>
          {shown.length === 0 && <p className="text-sm text-muted-foreground">{t.none}</p>}
          <ul className="flex flex-col gap-3">
            {shown.map((r) => {
              const dir = directionsUrl(r, apple);
              const chain = chainSearches(r, city, apple);
              const pic = photo(r.photo ?? r.id);
              return (
                <li key={r.id}>
                  <Card className={cn("rounded-2xl", pic && "pt-0")}>
                    {pic && (
                      <div className="relative aspect-video bg-muted">
                        <Photo photo={pic} sizes="(min-width: 768px) 52rem, 100vw" />
                      </div>
                    )}
                    <CardHeader className="gap-1">
                      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <span aria-hidden className="size-2.5 rounded-full" style={{ background: CATEGORIES[r.category].color }} />
                        {CATEGORIES[r.category].label[lang]} · {r.city}
                      </p>
                      <CardTitle className="text-lg">{r.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2 text-sm">
                      {r.address ? (
                        <p className="flex gap-1.5"><MapPinIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{r.address}</p>
                      ) : r.chain ? (
                        <p className="text-muted-foreground">{t.several}</p>
                      ) : (
                        <p className="text-muted-foreground">{t.noPin}</p>
                      )}
                      {r.approximate && <p className="text-xs text-muted-foreground">{t.approx}</p>}
                      <p>{r.description[lang]}</p>
                      {r.howTo && <p><strong>{t.how}:</strong> {r.howTo[lang]}</p>}
                      {r.hours && <p><strong>{t.when}:</strong> {r.hours[lang]}</p>}
                      <div className="mt-1 flex flex-wrap gap-2">
                        {chain.map((s) => (
                          <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "default" }), "h-11 px-4")}>
                            <MapPinIcon data-icon="inline-start" /> {s.town ? t.chainIn(r.chain!, s.town) : t.chainNear(r.chain!)}
                          </a>
                        ))}
                        {dir && (
                          <a href={dir} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "default" }), "h-11 px-4")}>
                            <NavigationIcon data-icon="inline-start" /> {t.directions}
                          </a>
                        )}
                        {hasPin(r) && (
                          <Button
                            variant="outline"
                            className="h-11 px-4"
                            onClick={() => {
                              setFocus((f) => ({ id: r.id, n: (f?.n ?? 0) + 1 }));
                              setView("map");
                              window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
                            }}
                          >
                            <MapIcon data-icon="inline-start" /> {t.showOnMap}
                          </Button>
                        )}
                        {r.url && (
                          <a href={r.url} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "h-11 max-w-full px-4")}>
                            <span className="truncate">{r.urlLabel ?? domain(r.url)}</span> <ExternalLinkIcon data-icon="inline-end" />
                          </a>
                        )}
                        {r.email && (
                          <a href={`mailto:${r.email}`} aria-label={`${t.email}: ${r.email}`} className={cn(buttonVariants({ variant: "outline" }), "h-11 max-w-full px-4")}>
                            <MailIcon data-icon="inline-start" /> <span className="truncate">{r.email}</span>
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{t.checked} {r.checked} · {r.source}</p>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {SUGGEST_EMAIL && (
        <a
          href={`mailto:${SUGGEST_EMAIL}?subject=${encodeURIComponent("Survival Copilot: suggest a place")}&body=${encodeURIComponent(`Name of the place:\nCity: ${city === "other" ? "" : cityName}\nAddress:\nWhat it offers:\nLink (if any):\n`)}`}
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 self-start")}
        >
          <MailIcon data-icon="inline-start" /> {t.suggest}
        </a>
      )}
    </div>
  );
}
