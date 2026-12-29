"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { PauseIcon, PlayIcon } from "lucide-react";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { COPY } from "./DemoClip.copy";


const SRC = "/media/scam-demo.mp4";
const POSTER = "/media/scam-demo-poster.jpg";

/**
 * The 6-second Scam Checker clip (720x1280, no sound). It loads nothing until it's near the screen,
 * plays when half of it is visible and pauses when it leaves. With reduced motion or data saver on,
 * it shows the poster and waits for Play. The poster is a lazy next/image (resized, WebP) laid over
 * the video until it plays, because a <video poster> always downloads at once, even far down the page. The Pause/Play button is always there (WCAG 2.2.2:
 * moving content longer than 5 seconds must be pausable).
 */
export function DemoClip({ className }: { className?: string }) {
  const [lang] = useLang();
  const t = COPY[lang];
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false); // first frame shown: the poster image can go
  const [posterFailed, setPosterFailed] = useState(false); // offline: show the plain red card
  // false until the person presses Play, when autoplay isn't wanted.
  const auto = useRef(true);
  const stopped = useRef(false); // the person pressed Pause: don't restart on scroll

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    auto.current = !reduce && !saveData;
    const onPlay = () => setPlaying(true);
    const onPlaying = () => setStarted(true);
    const onPause = () => setPlaying(false);
    v.addEventListener("play", onPlay);
    v.addEventListener("playing", onPlaying);
    v.addEventListener("pause", onPause);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (auto.current && !stopped.current) v.play().catch(() => {});
        } else if (!v.paused) v.pause();
      },
      { threshold: 0.5 },
    );
    io.observe(v);
    return () => {
      io.disconnect();
      v.removeEventListener("play", onPlay);
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("pause", onPause);
    };
  }, []);

  function toggle() {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      stopped.current = false;
      auto.current = true; // pressing Play is consent to play while it's on screen
      v.play().catch(() => {});
    } else {
      stopped.current = true;
      v.pause();
    }
  }

  return (
    <figure className={cn("flex flex-col gap-3", className)}>
      <div className="relative aspect-[9/16] overflow-hidden rounded-3xl bg-[#c8001e] shadow-xl ring-1 ring-border">
        <video
          ref={video}
          src={SRC}
          muted
          loop
          playsInline
          preload="none"
          width={720}
          height={1280}
          aria-label={t.label}
          className="absolute inset-0 size-full object-cover"
        />
        {!started && !posterFailed && (
          <Image src={POSTER} alt="" fill onError={() => setPosterFailed(true)} sizes="(min-width: 1024px) 272px, (min-width: 768px) 224px, 240px" className="object-cover" />
        )}
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? t.pause : t.play}
          className="absolute right-3 bottom-3 flex size-11 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-sm outline-none hover:bg-black/80 focus-visible:ring-3 focus-visible:ring-white/70"
        >
          {playing ? <PauseIcon aria-hidden className="size-5" /> : <PlayIcon aria-hidden className="size-5 translate-x-px" />}
        </button>
      </div>
      <figcaption className="text-center text-sm text-muted-foreground">{t.caption}</figcaption>
    </figure>
  );
}
