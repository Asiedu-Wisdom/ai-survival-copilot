"use client";

import { useState } from "react";
import Image from "next/image";
import type { Photo as PhotoData } from "@/data/photos";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";

/**
 * A photo from data/photos.ts, filling its parent (which must be `relative` and sized).
 * - Lazy by default. Pass `preload` only for the first photo visible on the page (Next.js 16 name;
 *   `priority` is deprecated). It also gets fetchPriority="high".
 * - Blurred preview while it loads (from the static import), so nothing jumps.
 * - If it can't load (offline and not saved yet), it disappears and the parent's background shows.
 * - `decorative`: empty alt, for photos behind text that says the same thing.
 */
export function Photo({
  photo,
  sizes,
  preload = false,
  decorative = false,
  zoom = false,
  position,
  quality,
  className,
}: {
  photo: PhotoData;
  sizes: string;
  preload?: boolean;
  decorative?: boolean;
  /** Zoom to 1.03 when a parent with the `group/photo` class is hovered with a mouse. */
  zoom?: boolean;
  /** Overrides the photo's own object-position, for a crop very different from the usual one. */
  position?: string;
  /** JPEG quality: 75 (default) or 60, for photos that are always darkened (next.config.mjs). */
  quality?: 60 | 75;
  className?: string;
}) {
  const [lang] = useLang();
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <Image
      src={photo.src}
      alt={decorative ? "" : photo.alt[lang]}
      fill
      sizes={sizes}
      quality={quality}
      placeholder="blur"
      preload={preload}
      fetchPriority={preload ? "high" : undefined}
      onError={() => setFailed(true)}
      style={position || photo.position ? { objectPosition: position || photo.position } : undefined}
      className={cn(
        "object-cover",
        zoom && "transition-transform duration-500 ease-out motion-safe:pointer-fine:group-hover/photo:scale-[1.03]",
        className,
      )}
    />
  );
}
