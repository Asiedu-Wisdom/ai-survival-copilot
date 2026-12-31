"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, PauseIcon, PlayIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Photo } from "@/components/Photo";
import { TypeText, typeDuration } from "@/components/TypeText";
import { useRotation } from "@/components/useRotation";
import { photo } from "@/data/photos";
import { HERO_SLIDES, LANDING, SLIDE_SECONDS } from "@/components/landing/content";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";

const pad = "px-[max(1rem,env(safe-area-inset-left))]";
const eyebrow = "text-xs font-semibold tracking-widest uppercase";
// pt keeps the accent of "RÉUSSIR" clear of the line above: the line height is tighter than the letters.
const display = "font-display uppercase leading-[0.92] tracking-tight pt-[0.12em]";
const titleSize = "text-5xl md:text-6xl lg:text-7xl";
const BLUE = "#14193a";

/**
 * Shared darkening, the same on every photo, so white text keeps 4.5:1 or more: a soft dark ellipse
 * behind the centred text, a little more on the left (slide names) and at the top (menu). Every layer
 * fades to nothing, so no edge shows.
 */
const SHADE = [
  "radial-gradient(ellipse 62% 70% at 50% 54%, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0.2) 100%)",
  "linear-gradient(to right, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.45) 20%, rgba(0,0,0,0.15) 32%, rgba(0,0,0,0) 42%)",
  "linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 26%)",
  "linear-gradient(rgba(0,0,0,0.12), rgba(0,0,0,0.12))",
].join(", ");
/** The extra layer under the shared one, for a very bright photo (from md up; 65% below md). */
const EXTRA_DARK = "linear-gradient(to right, rgba(11,15,38,0.55) 0%, rgba(11,15,38,0.55) 42%, rgba(11,15,38,0.3) 70%, rgba(11,15,38,0.12) 100%)";

/**
 * The landing hero: a full-width background picture that changes by itself every 7 seconds, with the
 * text centred over it (W3C carousel pattern). Slide 1 is in the server HTML and is the only one that
 * preloads its photo; the next slide's photo loads after the page has finished loading. The height
 * never changes between slides: the texts are stacked in one grid cell, so the cell is as tall as the
 * longest one.
 *
 * From md up the slide names are a list at the bottom left, under the logo; a 4px bar beside the active
 * one fills in 7 seconds (it is the clock: its animationend shows the next picture). Below md there is
 * no room for the list: four thin bars instead. Pause/Play is alone at the bottom right.
 */
export function Hero() {
  const [lang] = useLang();
  const t = LANDING[lang].hero;
  // Keeps changing wherever the page is scrolled: only Pause, a hidden tab or keyboard focus stop it.
  const rot = useRotation<HTMLElement>(HERO_SLIDES.length, { pauseOffScreen: false });
  const { index } = rot;
  const n = HERO_SLIDES.length;

  // Which slides may load their picture: the first at once, the next one after the page load.
  const [pageLoaded, setPageLoaded] = useState(false);
  const [loaded, setLoaded] = useState<number[]>([0]);
  useEffect(() => {
    if (document.readyState === "complete") setPageLoaded(true);
    else {
      const on = () => setPageLoaded(true);
      window.addEventListener("load", on, { once: true });
      return () => window.removeEventListener("load", on);
    }
  }, []);
  useEffect(() => {
    const want = pageLoaded ? [index, (index + 1) % n] : [index];
    setLoaded((l) => (want.every((i) => l.includes(i)) ? l : [...new Set([...l, ...want])]));
  }, [index, pageLoaded, n]);

  const playState = { animationPlayState: rot.running ? "running" : "paused" } as const;
  const title0 = t.slides[0].title;
  const aiEdited = photo(HERO_SLIDES[index].photo)?.aiEdited;
  const fillKey = `${index}-${rot.auto}`;
  const fillProps = (vertical: boolean) => ({
    className: cn("absolute inset-0 bg-white", rot.auto && (vertical ? "rot-fill-y" : "rot-fill")),
    style: { ["--rot-dur" as string]: `${SLIDE_SECONDS}s`, ...playState },
    // Only the bar of the current layout is displayed, so only one of the two ever ends.
    onAnimationEnd: (e: React.AnimationEvent) => { if (e.target === e.currentTarget) rot.next(); },
  });

  return (
    <section
      ref={rot.ref}
      aria-roledescription="carousel"
      aria-label={t.region}
      {...rot.regionProps}
      className={cn(
        "relative -mt-[calc(4rem+env(safe-area-inset-top))] flex flex-col overflow-hidden text-white md:h-[clamp(480px,66svh,640px)]",
        pad,
      )}
      style={{ background: BLUE }}
    >
      {/* ---------- Pictures, edge to edge, stacked; the active one fades in over about 800 ms ---------- */}
      {HERO_SLIDES.map((s, i) => {
        const active = i === index;
        const p = photo(s.photo);
        if (!p) return null;
        return (
          <div
            key={s.id}
            aria-hidden
            className={cn("absolute inset-0 transition-opacity duration-800 ease-out motion-reduce:transition-none", active ? "opacity-100" : "opacity-0")}
            style={s.phonePosition ? { ["--phone-pos" as string]: s.phonePosition } : undefined}
          >
            {loaded.includes(i) && (
              <div className={cn("absolute inset-0", active && "hero-zoom")} style={active ? playState : undefined}>
                <Photo
                  photo={p}
                  decorative
                  preload={i === 0}
                  sizes="100vw"
                  quality={60}
                  className={s.phonePosition ? "max-md:![object-position:var(--phone-pos)]" : undefined}
                />
              </div>
            )}
            {s.extraDark && (
              <>
                <div className="absolute inset-0 md:hidden" style={{ background: "rgba(11,15,38,0.65)" }} />
                <div className="absolute inset-0 hidden md:block" style={{ background: EXTRA_DARK }} />
              </>
            )}
          </div>
        );
      })}
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: SHADE }} />
      {/* Phones: the text covers most of the picture, so a little more everywhere. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/35 md:hidden" />

      {/*
        One grid. Phones and tablets: the text, then a row with the bars (or names) and Pause.
        From lg: three columns, the names at the bottom left, the text in the middle, Pause at the
        bottom right; the side columns are the same width, so the text is centred on the page.
        In the DOM, Pause comes first (W3C carousel pattern), then the names, then the slides.
      */}
      <div className="relative mx-auto grid w-full max-w-[70rem] flex-1 grid-cols-[minmax(0,1fr)_auto] grid-rows-[minmax(0,1fr)_auto] gap-x-3 gap-y-6 pt-24 pb-2 md:gap-y-4 md:pt-16 md:pb-6 lg:grid-cols-[11rem_minmax(0,1fr)_11rem] lg:grid-rows-1">
        {/* ---------- Pause, alone at the bottom right (with the AI label when it applies) ---------- */}
        <div className="col-start-2 row-start-2 flex items-center justify-end gap-2 self-end lg:col-start-3 lg:row-start-1">
          <button
            type="button"
            onClick={rot.toggle}
            aria-label={rot.moving ? t.pause : t.play}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-black/30 ring-1 ring-white/50 outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-white/70"
          >
            {rot.moving ? <PauseIcon aria-hidden className="size-5" /> : <PlayIcon aria-hidden className="size-5 translate-x-px" />}
          </button>
          {aiEdited && (
            <span className="order-first rounded-full bg-black/60 px-2.5 py-1 text-xs leading-tight font-medium text-white lg:text-right">{t.aiEdited}</span>
          )}
        </div>

        {/* ---------- Slide names (md up) or four thin bars (phones) ---------- */}
        <div className="col-start-1 row-start-2 flex items-center gap-2 self-end md:flex-col md:items-start md:gap-0 lg:row-start-1">
          {HERO_SLIDES.map((s, i) => {
            const active = i === index;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => rot.go(i)}
                aria-current={active || undefined}
                className="group/label flex min-h-11 min-w-0 flex-1 items-center rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-white/70 md:flex-none md:gap-3 md:pr-2 md:pointer-fine:min-h-8"
              >
                {/* Phones: a thin horizontal bar. */}
                <span className="relative block h-0.5 w-full overflow-hidden rounded-full bg-white/30 md:hidden">
                  {active && <span key={fillKey} {...fillProps(false)} />}
                </span>
                {/* md up: a 4px vertical bar beside the active name only. */}
                <span className={cn("relative hidden h-5 w-1 shrink-0 overflow-hidden rounded-full md:block", active && "bg-white/30")}>
                  {active && <span key={fillKey} {...fillProps(true)} />}
                </span>
                <span
                  className={cn(
                    "sr-only text-sm transition-colors md:not-sr-only md:truncate",
                    active ? "font-semibold text-white" : "text-white/75 group-hover/label:text-white",
                  )}
                >
                  {t.slides[i].label}
                </span>
              </button>
            );
          })}
        </div>

        {/* ---------- Text and buttons, centred ---------- */}
        <div className="col-span-2 col-start-1 row-start-1 flex flex-col items-center self-center text-center lg:col-span-1 lg:col-start-2">
          {/* Slides: stacked in one cell, so the tallest sets the height. Only the active one can be reached. */}
          <div className="grid w-full" aria-live={rot.moving ? "off" : "polite"}>
            {t.slides.map((s, i) => {
              const active = i === index;
              return (
                <div
                  key={i}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={t.slideOf(i + 1, n, s.label)}
                  inert={!active}
                  className={cn("col-start-1 row-start-1", !active && "invisible")}
                >
                  {/* A new key replays the fade-and-rise each time a slide comes back. */}
                  <div key={active ? `on-${index}` : "off"} className={cn(active ? "hero-in" : "opacity-0")}>
                    <p className={cn(eyebrow, "mb-3 text-white/85 md:mb-4")}>{s.eyebrow}</p>
                    {i === 0 ? (
                      // Types itself out; a new key on language change types the new text.
                      <h1 key={lang} id="hero-title" className={cn(display, titleSize)}>
                        <TypeText text={title0[0]} start={150} />
                        <br />
                        <span className="text-brand-light"><TypeText text={title0[1]} start={150 + typeDuration(title0[0]) + 250} caret /></span>
                      </h1>
                    ) : (
                      <h2 className={cn(display, titleSize)}>
                        {s.title[0]}
                        <br />
                        <span className="text-brand-light">{s.title[1]}</span>
                      </h2>
                    )}
                    <p className="mx-auto mt-4 max-w-xl text-base text-white/90 md:text-lg">{s.sub}</p>
                    {s.after && <p className="mx-auto mt-2 max-w-xl text-sm font-medium text-white/90 md:text-base">{s.after}</p>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* "Build my checklist" never moves; only the second button changes with the slide. */}
          <div className="mt-6 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row md:mt-5">
            <Link href="/start" className={cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base font-semibold")}>
              {t.ctaChecklist} <ArrowRightIcon data-icon="inline-end" />
            </Link>
            <div className="grid">
              {HERO_SLIDES.map((s, i) => (
                <div key={s.id} inert={i !== index} className={cn("col-start-1 row-start-1", i !== index && "invisible")}>
                  <Link
                    href={s.href}
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "lg" }),
                      "h-12 w-full bg-black/20 px-6 text-base font-semibold text-white ring-1 ring-white/50 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    {t.slides[i].cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
