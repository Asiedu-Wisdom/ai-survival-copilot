"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, PauseIcon, PlayIcon } from "lucide-react";
import { useRotation } from "@/components/useRotation";
import { LANDING, STORIES, STORY_FALLBACK_SECONDS } from "@/components/landing/content";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";

/**
 * Four short clips that play one after the other, with progress marks like a phone status
 * (W3C carousel pattern). The clip is the clock: the bar follows video.currentTime / duration and
 * "ended" moves on. A clip that can't load or play shows its poster with a 6-second bar instead.
 *
 * Clips are muted, inline and preload="none": only the active clip loads, and the next one once the
 * active one plays. The poster is a lazy next/image laid over the video until it plays (a <video
 * poster> would download at once, even far down the page). Reduced motion or data saver: posters
 * only, until Play.
 *
 * layout "auto": text beside the clip from md up, the phone layout below. "phone": always the phone
 * layout (clip on top, bars above it, tap left or right to go back or on, hold to pause).
 */
export function StoryCard({ layout = "auto", className }: { layout?: "auto" | "phone"; className?: string }) {
  const [lang] = useLang();
  const t = LANDING[lang].stories;
  const rot = useRotation<HTMLElement>(STORIES.length);
  const { index, running } = rot;
  const n = STORIES.length;
  const wide = layout === "auto"; // md and up get the side-by-side layout

  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const root = rot.ref;
  const [started, setStarted] = useState<boolean[]>(() => STORIES.map(() => false));
  const [failed, setFailed] = useState<boolean[]>(() => STORIES.map(() => false));
  const [warmNext, setWarmNext] = useState(false); // the active clip plays: the next one may load
  const [seen, setSeen] = useState(false); // nothing loads before the card first runs (on screen) or Play
  useEffect(() => { if (running) setSeen(true); }, [running]);
  const fail = (i: number) => setFailed((f) => (f[i] ? f : f.map((x, j) => x || j === i)));

  // A new story starts from the beginning; the others stop.
  useEffect(() => {
    setWarmNext(false);
    videos.current.forEach((v, i) => {
      if (!v || i === index) return;
      v.pause();
      if (v.currentTime) v.currentTime = 0;
    });
    const v = videos.current[index];
    if (v && v.currentTime && v.ended) v.currentTime = 0;
    setFill(0);
  }, [index]);

  // Play the active clip while the clock runs; pause it otherwise.
  useEffect(() => {
    const v = videos.current[index];
    // No src yet (the card hasn't been on screen): wait, playing now would count as a failure.
    if (!v || failed[index] || !seen) return;
    if (running) {
      v.play().catch((e: DOMException) => {
        if (e?.name !== "AbortError") fail(index); // AbortError: a pause came first, not a failure
      });
    } else if (!v.paused) v.pause();
  }, [running, index, failed, seen]);

  // The bar follows the clip.
  function setFill(r: number) {
    root.current?.querySelectorAll<HTMLElement>("[data-clip-fill]").forEach((el) => {
      el.style.transform = `scaleX(${Math.min(1, Math.max(0, r))})`;
    });
  }
  useEffect(() => {
    const v = videos.current[index];
    if (!v || failed[index]) return;
    let raf = 0;
    const tick = () => {
      if (v.duration) setFill(v.currentTime / v.duration);
      raf = requestAnimationFrame(tick);
    };
    const onPlaying = () => {
      setStarted((s) => (s[index] ? s : s.map((x, j) => x || j === index)));
      setWarmNext(true);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    const onPause = () => {
      cancelAnimationFrame(raf);
      if (v.duration) setFill(v.currentTime / v.duration);
    };
    const onEnded = () => {
      cancelAnimationFrame(raf);
      setFill(1);
      rot.next();
    };
    const onError = () => fail(index);
    v.addEventListener("playing", onPlaying);
    v.addEventListener("pause", onPause);
    v.addEventListener("ended", onEnded);
    v.addEventListener("error", onError);
    if (!v.paused) onPlaying();
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("ended", onEnded);
      v.removeEventListener("error", onError);
    };
  }, [index, failed]);

  // Phones: tap the left third to go back, the rest to go on; press and hold to pause.
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holding = useRef(false);
  const endHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    if (holding.current) {
      holding.current = false;
      rot.hold(false);
      return true;
    }
    return false;
  };
  const tapProps = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      holding.current = false;
      holdTimer.current = setTimeout(() => {
        holding.current = true;
        rot.hold(true);
      }, 250);
    },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
      if (endHold()) return;
      const box = e.currentTarget.getBoundingClientRect();
      if (e.clientX - box.left < box.width / 3) rot.prev();
      else rot.next();
    },
    onPointerCancel: () => endHold(),
    onPointerLeave: () => endHold(),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };

  const fallback = failed[index] || !rot.ready;
  const playState = { animationPlayState: running ? "running" : "paused" } as const;

  /** The fill of the active mark: follows the clip, or a 6-second CSS bar for a clip that can't play. */
  const fill = (i: number) => {
    if (i < index) return <span className="absolute inset-0 bg-current" />;
    if (i > index) return null;
    if (!rot.auto) return <span className="absolute inset-0 bg-current" />; // still: the whole mark shows which one
    if (failed[i])
      return (
        <span
          key={`f-${index}`}
          className="rot-fill absolute inset-0 bg-current"
          style={{ ["--rot-dur" as string]: `${STORY_FALLBACK_SECONDS}s`, ...playState }}
          onAnimationEnd={(e) => {
            // Both layouts' marks exist; only the visible one moves on.
            if (e.target === e.currentTarget && e.currentTarget.offsetParent) rot.next();
          }}
        />
      );
    return <span data-clip-fill className="absolute inset-0 origin-left bg-current" style={{ transform: "scaleX(0)" }} />;
  };

  const pauseButton = (extra: string) => (
    <button
      type="button"
      onClick={rot.toggle}
      aria-label={rot.moving ? t.pause : t.play}
      className={cn("flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-white/70", extra)}
    >
      {rot.moving ? <PauseIcon aria-hidden className="size-5" /> : <PlayIcon aria-hidden className="size-5 translate-x-px" />}
    </button>
  );

  return (
    <section
      ref={rot.ref}
      aria-roledescription="carousel"
      aria-label={t.region}
      {...rot.regionProps}
      className={cn(
        "flex flex-col gap-5 overflow-hidden rounded-[2rem] bg-brand p-4 text-brand-foreground",
        wide && "md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-10 md:p-10 lg:gap-16 lg:p-14",
        className,
      )}
    >
      {/* ---------- The clip: first in the DOM (on top on phones), on the right of wide cards ---------- */}
      <figure className={cn("flex flex-col gap-2", wide && "md:order-last md:w-60 lg:w-72")}>
        <div className={cn("relative mx-auto aspect-[9/16] w-full max-w-[17rem] overflow-hidden rounded-3xl bg-black/25 shadow-xl ring-1 ring-white/15", wide && "md:max-w-none")}>
          {/* Phone layout: Pause first in the tab order, shown on the clip. */}
          {pauseButton(cn("absolute right-2.5 bottom-2.5 z-10 bg-black/60 text-white backdrop-blur-sm hover:bg-black/75", wide && "md:hidden"))}
          {STORIES.map((s, i) => {
            const active = i === index;
            const load = seen && (active || (warmNext && i === (index + 1) % n));
            return (
              <video
                key={s.id}
                ref={(el) => { videos.current[i] = el; }}
                src={load && !failed[i] ? s.src : undefined}
                muted
                playsInline
                preload={active ? "none" : "auto"}
                width={720}
                height={1280}
                aria-label={t.items[i].title}
                aria-hidden={!active}
                className={cn("absolute inset-0 size-full object-cover", !active && "invisible")}
              />
            );
          })}
          {(!started[index] || fallback) && (
            <Image
              key={STORIES[index].poster}
              src={STORIES[index].poster}
              alt=""
              fill
              sizes={wide ? "(min-width: 1024px) 288px, (min-width: 768px) 240px, 272px" : "272px"}
              className="object-cover"
            />
          )}

          {/* Tap zones (phone layout): left third back, the rest on; hold to pause. Keyboard users have the buttons. */}
          <div aria-hidden className={cn("absolute inset-0 touch-manipulation select-none [-webkit-touch-callout:none]", wide && "md:hidden")} {...tapProps} />

          {/* Bars above the clip (phone layout), one button per story. */}
          <div className={cn("absolute inset-x-2 top-0 flex gap-1", wide && "md:hidden")}>
            {STORIES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => rot.go(i)}
                aria-current={i === index || undefined}
                aria-label={t.storyOf(i + 1, n, t.items[i].title)}
                className="flex h-11 flex-1 items-start pt-2.5 outline-none focus-visible:ring-3 focus-visible:ring-white/70"
              >
                <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-white/40 text-white shadow-sm">{fill(i)}</span>
              </button>
            ))}
          </div>
        </div>
        <figcaption className={cn("text-center text-xs text-white/80", wide && "md:text-sm")}>{t.clipNote}</figcaption>
      </figure>

      {/* Wide cards: the Pause button comes first in the tab order (the clip's own controls are
          hidden there) and sits after the dots. */}
      <div className={cn("contents", wide && "md:flex md:flex-col md:gap-6")}>
        {/* ---------- Dots (wide layout) ---------- */}
        <div className={cn("hidden", wide && "md:order-last md:flex md:items-center md:gap-1")}>
          {pauseButton("order-last ml-2 ring-1 ring-white/40 hover:bg-white/10")}
          {STORIES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => rot.go(i)}
              aria-current={i === index || undefined}
              aria-label={t.storyOf(i + 1, n, t.items[i].title)}
              className={cn("flex h-11 items-center justify-center rounded-full outline-none transition-[width] duration-300 focus-visible:ring-3 focus-visible:ring-white/70 motion-reduce:transition-none", i === index ? "w-16" : "w-11")}
            >
              <span className={cn("relative block h-2 overflow-hidden rounded-full bg-white/35 text-white transition-[width] duration-300 motion-reduce:transition-none", i === index ? "w-12" : "w-2", i < index && "bg-white/70")}>
                {i === index && fill(i)}
              </span>
            </button>
          ))}
        </div>

        {/* ---------- Text, stacked so the longest sets the height ---------- */}
        <div className={cn("grid px-2 pb-2", wide && "md:px-0 md:pb-0")} aria-live={rot.moving ? "off" : "polite"}>
          {STORIES.map((s, i) => {
            const active = i === index;
            const it = t.items[i];
            return (
              <div
                key={s.id}
                role="group"
                aria-roledescription="slide"
                aria-label={t.storyOf(i + 1, n, it.title)}
                inert={!active}
                className={cn("col-start-1 row-start-1 flex flex-col gap-3", !active && "invisible")}
              >
                <div key={active ? `on-${index}` : "off"} className={cn("flex flex-col gap-3", active ? "hero-in" : "opacity-0")}>
                  <h3 className={cn("text-2xl leading-tight font-semibold", wide && "md:text-3xl lg:text-4xl")}>{it.title}</h3>
                  <p className={cn("text-base text-white/90", wide && "md:text-lg")}>{it.text}</p>
                  <Link
                    href={s.href}
                    className="mt-1 inline-flex h-11 items-center gap-2 self-start rounded-lg bg-white px-5 text-[15px] font-semibold text-black outline-none hover:bg-white/90 focus-visible:ring-3 focus-visible:ring-white/70"
                  >
                    {it.cta} <ArrowRightIcon aria-hidden className="size-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </section>
  );
}
