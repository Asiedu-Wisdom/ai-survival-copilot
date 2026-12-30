"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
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
 * The landing hero: four slides that change by themselves every 7 seconds (W3C carousel pattern).
 * Slide 1 is in the server HTML and is the only one that preloads its photo; the next slide's photo
 * loads after the page has finished loading. The height never changes between slides: the texts are
 * stacked in one grid cell, so the cell is as tall as the longest one.
 */
export function Hero() {
  const [lang] = useLang();
  const t = LANDING[lang].hero;
  const rot = useRotation<HTMLElement>(HERO_SLIDES.length);
  const { index } = rot;
  const n = HERO_SLIDES.length;

  // Which slides may load their background: the first at once, the next one after the page load.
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
      {/* ---------- Backgrounds, stacked; the active one fades in over about 800 ms ---------- */}
      {HERO_SLIDES.map((s, i) => {
        const active = i === index;
        const p = "photo" in s ? photo(s.photo) : undefined;
        return (
          <div key={s.id} aria-hidden className={cn("absolute inset-0 transition-opacity duration-800 ease-out motion-reduce:transition-none", active ? "opacity-100" : "opacity-0")}>
            {p && (
              // Phones and tablets: the photo behind the text, darkened. From lg: the right 66%, fading into the blue.
              <div className="absolute inset-y-0 right-0 w-full overflow-hidden lg:w-[66%]">
                {loaded.includes(i) && (
                  <div className={cn("absolute inset-0", active && "hero-zoom")} style={active ? playState : undefined}>
                    <Photo
                      photo={p}
                      decorative
                      preload={i === 0}
                      position={"position" in s ? s.position : undefined}
                      sizes="(min-width: 1024px) 66vw, 100vw"
                    />
                  </div>
                )}
                {/* Dark enough for 4.5:1 under the light-blue title line on the brightest photo. */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/80 to-black/75 lg:hidden" />
                <div className="absolute inset-0 hidden lg:block" style={{ background: `linear-gradient(to right, ${BLUE} 0%, ${BLUE} 22%, ${BLUE}d9 40%, ${BLUE}66 62%, transparent 85%)` }} />
                <div className="absolute inset-x-0 bottom-0 hidden h-1/3 bg-gradient-to-t from-black/55 to-transparent lg:block" />
              </div>
            )}
            {"poster" in s && loaded.includes(i) && (
              // The Scam Checker, as a tilted phone on the right (computers only).
              <div className="absolute top-1/2 right-[max(2rem,calc((100%-72rem)/2+2rem))] hidden aspect-[9/16] h-[72%] -translate-y-1/2 rotate-6 overflow-hidden rounded-[1.75rem] shadow-2xl ring-1 ring-white/20 lg:block">
                <Image src={s.poster} alt="" fill sizes="260px" className="object-cover" />
              </div>
            )}
          </div>
        );
      })}

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end pt-24 md:pt-20">
        {/* Bottom row (shown last, but first in the tab order): Pause/Play, then the four labels. */}
        <div className="order-last mt-6 flex items-stretch gap-2 pb-2 md:mt-5 md:gap-5 md:pb-4">
          <button
            type="button"
            onClick={rot.toggle}
            aria-label={rot.moving ? t.pause : t.play}
            className="order-last flex size-11 shrink-0 items-center justify-center self-center rounded-full ring-1 ring-white/40 outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-white/70"
          >
            {rot.moving ? <PauseIcon aria-hidden className="size-5" /> : <PlayIcon aria-hidden className="size-5 translate-x-px" />}
          </button>
          {HERO_SLIDES.map((s, i) => {
            const active = i === index;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => rot.go(i)}
                aria-current={active || undefined}
                className="group/label flex min-h-11 min-w-0 flex-1 flex-col justify-center gap-2 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-white/70 md:justify-start md:pt-1"
              >
                <span className="relative block h-0.5 w-full overflow-hidden rounded-full bg-white/25">
                  {active && (
                    <span
                      key={`${index}-${rot.auto}`}
                      className={cn("absolute inset-0 bg-white", rot.auto ? "rot-fill" : "")}
                      style={{ ["--rot-dur" as string]: `${SLIDE_SECONDS}s`, ...playState }}
                      onAnimationEnd={(e) => { if (e.target === e.currentTarget) rot.next(); }}
                    />
                  )}
                </span>
                <span className={cn("sr-only truncate text-sm font-medium transition-colors md:not-sr-only", active ? "text-white" : "text-white/65 group-hover/label:text-white")}>
                  {t.slides[i].label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Slides: stacked in one cell, so the tallest sets the height. Only the active one can be reached. */}
        <div className="grid" aria-live={rot.moving ? "off" : "polite"}>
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
                  <p className={cn(eyebrow, "mb-3 text-white/80 md:mb-4")}>{s.eyebrow}</p>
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
                  <p className="mt-4 max-w-xl text-base text-white/90 md:text-lg lg:max-w-[34rem]">{s.sub}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* "Build my checklist" never moves; only the second button changes with the slide. */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row md:mt-5">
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
                    "h-12 w-full px-6 text-base font-semibold text-white ring-1 ring-white/40 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {t.slides[i].cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
