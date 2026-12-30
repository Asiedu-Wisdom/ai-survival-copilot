// Every photo the site shows. A slot without a photo keeps its old design (no grey box).
//
// TO ADD A PHOTO:
// 1. Put the original in photos-in/ (git-ignored) and run `node scripts/photos.mjs`. It applies the
//    rotation, removes GPS and other metadata, resizes to 2000 px max and writes assets/photos/<name>.jpg.
// 2. Add an entry below. The id is a slot (hero, street, ask, welcome, food, market, papers, closing) or the id
//    of a place in data/resources.ts (for example "wazemmes"), which then shows it on its card.
// 3. People who can be recognised need their written consent ("written"). Stock photos ("stock")
//    need the photographer, the page link and the licence, and must never be captioned as Lille
//    or Roubaix, unless the photo really was taken there: then set `place` to that city.
//    tests/photos.test.ts checks the alt text and the credits.
//
// Imports are relative (not "@/") so the tests can load this file with Node.

import type { StaticImageData } from "next/image";
import lille from "../assets/photos/lille.jpg";
import street from "../assets/photos/street.jpg";
import ask from "../assets/photos/ask.jpg";
import welcome from "../assets/photos/welcome.jpg";
import market from "../assets/photos/market.jpg";

export const SLOTS = ["hero", "street", "ask", "welcome", "food", "market", "papers", "closing"] as const;
export type Slot = (typeof SLOTS)[number];

export type Consent = "none-needed" | "written" | "stock";

export interface Photo {
  /** A slot, or the id of a place in data/resources.ts. */
  id: Slot | (string & {});
  /** Static import: width, height and the blur placeholder come with it. */
  src: StaticImageData;
  alt: { en: string; fr: string };
  /** Photographer, when it isn't our own photo. */
  credit?: string;
  /** Where the photo comes from (needed for photos that aren't ours). */
  sourceUrl?: string;
  licence?: string;
  /** "none-needed": nobody recognisable. "written": everyone recognisable agreed in writing. */
  consent: Consent;
  /** CSS object-position, to keep faces and the subject in frame when the photo is cropped. */
  position?: string;
  /** The city the photo was really taken in. Only then may its alt text name Lille or Roubaix. */
  place?: "Lille" | "Roubaix";
  /** Edited with AI: a small "AI-edited photo" label shows while it is on screen. */
  aiEdited?: boolean;
}

const UNSPLASH = "Unsplash License";

export const PHOTOS: Photo[] = [
  {
    id: "hero",
    src: lille,
    alt: {
      en: "People walking past ornate old buildings on a square in Lille at sunset",
      fr: "Des passants devant de vieux immeubles ornés, sur une place de Lille au coucher du soleil",
    },
    credit: "Zhu Yunxiao",
    sourceUrl: "https://unsplash.com/photos/a-group-of-people-walking-in-a-city-ac-Kw8EbQVs",
    licence: UNSPLASH,
    consent: "stock",
    position: "50% 62%",
    place: "Lille",
  },
  {
    id: "street",
    src: street,
    alt: {
      en: "An empty cobblestone street lined with old brick buildings in Lille",
      fr: "Une rue pavée et vide, bordée de vieux immeubles en brique, à Lille",
    },
    credit: "Zhu Yunxiao",
    sourceUrl: "https://unsplash.com/photos/a-cobblestone-street-lined-with-old-buildings-a5KkNtSEK3A",
    licence: UNSPLASH,
    consent: "stock",
    position: "50% 60%",
    place: "Lille",
  },
  {
    // A real student, who gave permission. Never add a place or a name to it.
    id: "ask",
    src: ask,
    alt: {
      en: "A student with long braids working on a laptop",
      fr: "Une étudiante aux longues tresses travaille sur un ordinateur portable",
    },
    credit: "Student photo used with permission, edited with AI. Room by Daniel Thomas",
    sourceUrl: "https://unsplash.com/photos/woman-using-laptop-in-workspace-HA-0i0E7sq4",
    licence: "Unsplash License (room)",
    consent: "written",
    position: "50% 22%",
    aiEdited: true,
  },
  {
    id: "welcome",
    src: welcome,
    alt: {
      en: "A student with a patterned bag working on a laptop",
      fr: "Un étudiant avec un sac à motifs travaille sur un ordinateur portable",
    },
    credit: "Seth Ebenezer Tetteh",
    sourceUrl: "https://unsplash.com/photos/a-man-with-a-laptop-in-his-hand-DeqswsZEO3Y",
    licence: UNSPLASH,
    consent: "stock",
    position: "50% 22%",
  },
  {
    // A market in Uganda, not in France: never caption it as Lille or Roubaix.
    id: "market",
    src: market,
    alt: {
      en: "Fruit and vegetables piled high on a market stall",
      fr: "Fruits et légumes empilés sur un étal de marché",
    },
    credit: "Ivan Sabayuki",
    sourceUrl: "https://unsplash.com/photos/abundant-fresh-fruits-and-vegetables-at-an-outdoor-market-2WmVYrCwEKg",
    licence: UNSPLASH,
    consent: "stock",
  },
];

/** The photo for a slot or a place, if there is one. */
export function photo(id: string): Photo | undefined {
  return PHOTOS.find((p) => p.id === id);
}
