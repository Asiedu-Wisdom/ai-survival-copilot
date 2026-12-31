"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, PauseIcon, PlayIcon } from "lucide-react";
import { useRotation } from "@/components/useRotation";
import { LANDING, STORIES, STORY_FALLBACK_SECONDS } from "@/components/landing/content";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";

const BLUE = "#14193a";

/**
 * The status card: short landscape clips (16:10) that play one after the other, with small dots like
 * a phone status (W3C carousel pattern). It runs on its own: the hero's Pause doesn't pause it, and
 * the two never share a progress bar.
 *
 * The clip is the clock: the active dot stretches into a pill that follows video.currentTime /
 * duration, and "ended" moves on. A clip that can't load or play shows its poster with a 6-second
 * pill instead.
 *
 * Clips are muted, inline and preload="none", and play by themselves while any part of the card is on screen:
 * only the active clip loads, and the next one once the active one plays. The poster is a lazy
 * next/image laid over the video until it plays (a <video poster> would download at once). Paused,
 * or with reduced motion or data saver: the poster with a large round Play button.
 *
 * The mouse resting on the card never pauses it. On a touch screen, pressing and holding the video
 * pauses it until the finger lifts, like a phone status.
 *
 * layout "auto": text on the left and the clip on the right from md up, the phone layout below.
 * "phone": always the phone layout (clip on top, text and dots under it).
 */
export function StoryCard({ layout = "auto", className }: { layout?: "auto" | "phone"; className?: string }) {
  const [lang] = useLang();
  const t = LANDING[lang].stories;
  // Plays while any part of the card shows, and pauses only once it is completely off screen.
  const rot = useRotation<HTMLElement>(STORIES.length, { pauseOffScreen: true });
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

  // The pill follows the clip.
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

  // Touch screens: press and hold the video to pause it; it carries on when the finger lifts.
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holding = useRef(false);
  const endHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    if (holding.current) {
      holding.current = false;
      rot.hold(false);
    }
  };
  const holdProps = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") return;
      endHold();
      holdTimer.current = setTimeout(() => {
        holding.current = true;
        rot.hold(true);
      }, 250);
    },
    onPointerUp: endHold,
    onPointerCancel: endHold,
    onPointerLeave: endHold,
    onContextMenu: (e: React.MouseEvent) => { if (holding.current) e.preventDefault(); },
  };

  const paused = !rot.moving; // Pause pressed, keyboard focus, reduced motion or data saver
  const showPoster = paused || !started[index] || failed[index] || !rot.ready;
  const playState = { animationPlayState: running ? "running" : "paused" } as const;

  /** The active pill's fill: follows the clip, or a 6-second CSS bar for a clip that can't play. */
  const fill = () => {
    if (!rot.auto) return <span className="absolute inset-0 bg-white" />; // still: the whole pill shows which one
    if (failed[index])
      return (
        <span
          key={`f-${index}`}
          className="rot-fill absolute inset-0 bg-white"
          style={{ ["--rot-dur" as string]: `${STORY_FALLBACK_SECONDS}s`, ...playState }}
          onAnimationEnd={(e) => { if (e.target === e.currentTarget) rot.next(); }}
        />
      );
    return <span data-clip-fill className="absolute inset-0 origin-left bg-white" style={{ transform: "scaleX(0)" }} />;
  };

  return (
    <section
      ref={rot.ref}
      aria-roledescription="carousel"
      aria-label={t.region}
      {...rot.regionProps}
      className={cn(
        "grid gap-5 overflow-hidden rounded-[2rem] p-4 text-white shadow-xl sm:p-5",
        wide && "md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:items-stretch md:gap-8 md:p-8 lg:gap-12 lg:p-10",
        className,
      )}
      style={{ background: BLUE }}
    >
      {/* ---------- The clip: first in the DOM (on top on phones), on the right of wide cards ---------- */}
      <figure className={cn("flex flex-col gap-2", wide && "md:order-last md:self-center")}>
        <div className="relative aspect-[16/10] w-full touch-manipulation overflow-hidden rounded-2xl bg-black/30 ring-1 ring-white/10 select-none [-webkit-touch-callout:none]" {...holdProps}>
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
                width={1280}
                height={800}
                aria-label={t.items[i].title}
                aria-hidden={!active}
                className={cn("absolute inset-0 size-full object-cover", !active && "invisible")}
              />
            );
          })}
          {showPoster && (
            <Image
              key={STORIES[index].poster}
              src={STORIES[index].poster}
              alt=""
              fill
              sizes={wide ? "(min-width: 1152px) 620px, (min-width: 768px) 55vw, 100vw" : "(min-width: 640px) 560px, 100vw"}
              className="object-cover"
            />
          )}
          {paused && (
            <button
              type="button"
              onClick={rot.toggle}
              aria-label={t.play}
              className="absolute inset-0 m-auto flex size-16 items-center justify-center rounded-full bg-white text-black shadow-xl ring-1 ring-black/10 outline-none hover:bg-white/90 focus-visible:ring-4 focus-visible:ring-white/70 md:size-20"
            >
              <PlayIcon aria-hidden className="size-7 translate-x-0.5 fill-current md:size-8" />
            </button>
          )}
        </div>
        <figcaption className="text-xs text-white/80">{t.clipNote}</figcaption>
      </figure>

      {/* ---------- Text, then the dots at the bottom ---------- */}
      <div className={cn("flex flex-col gap-4 px-1", wide && "md:justify-between md:gap-6 md:px-0")}>
        {/* Dots, shown last but first in the tab order; Pause comes after them. */}
        <div className="order-last -ml-4 flex items-center">
          <button
            type="button"
            onClick={rot.toggle}
            aria-label={rot.moving ? t.pause : t.play}
            className="order-last ml-2 flex size-11 shrink-0 items-center justify-center rounded-full ring-1 ring-white/40 outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-white/70"
          >
            {rot.moving ? <PauseIcon aria-hidden className="size-5" /> : <PlayIcon aria-hidden className="size-5 translate-x-px" />}
          </button>
          {STORIES.map((s, i) => {
            const active = i === index;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => rot.go(i)}
                aria-current={active || undefined}
                aria-label={t.storyOf(i + 1, n, t.items[i].title)}
                className={cn(
                  "flex h-11 items-center justify-center rounded-full outline-none transition-[width] duration-300 focus-visible:ring-3 focus-visible:ring-white/70 motion-reduce:transition-none",
                  active ? "w-14" : "w-11",
                )}
              >
                <span
                  className={cn(
                    "relative block h-2 overflow-hidden rounded-full bg-white/35 transition-[width] duration-300 motion-reduce:transition-none",
                    active ? "w-10" : "w-2",
                  )}
                >
                  {active && fill()}
                </span>
              </button>
            );
          })}
        </div>

        {/* Stacked so the longest sets the height. */}
        <div className="grid" aria-live={rot.moving ? "off" : "polite"}>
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
                className={cn("col-start-1 row-start-1", !active && "invisible")}
              >
                <div key={active ? `on-${index}` : "off"} className={cn("flex flex-col items-start gap-3", active ? "hero-in" : "opacity-0")}>
                  <h2 className={cn("text-2xl leading-tight font-semibold", wide && "md:text-3xl lg:text-4xl")}>{it.title}</h2>
                  <p className={cn("text-base text-white/90", wide && "md:text-lg")}>{it.text}</p>
                  <Link
                    href={s.href}
                    className="mt-1 inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-[15px] font-semibold text-black outline-none hover:bg-white/90 focus-visible:ring-3 focus-visible:ring-white/70"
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
