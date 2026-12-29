// Every photo the site shows. A slot without a photo keeps its old design (no grey box).
//
// TO ADD A PHOTO:
// 1. Put the original in photos-in/ (git-ignored) and run `node scripts/photos.mjs`. It applies the
//    rotation, removes GPS and other metadata, resizes to 2000 px max and writes assets/photos/<name>.jpg.
// 2. Add an entry below. The id is a slot (hero, welcome, food, market, papers, closing) or the id
//    of a place in data/resources.ts (for example "wazemmes"), which then shows it on its card.
// 3. People who can be recognised need their written consent ("written"). Stock photos ("stock")
//    need the photographer, the page link and the licence, and must never be captioned as Lille
//    or Roubaix. tests/photos.test.ts checks the alt text and the credits.
//
// Imports are relative (not "@/") so the tests can load this file with Node.

import type { StaticImageData } from "next/image";
import hero from "../assets/photos/hero.jpg";
import welcome from "../assets/photos/welcome.jpg";
import market from "../assets/photos/market.jpg";

export const SLOTS = ["hero", "welcome", "food", "market", "papers", "closing"] as const;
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
}

const UNSPLASH = "Unsplash License";

export const PHOTOS: Photo[] = [
  {
    id: "hero",
    src: hero,
    alt: {
      en: "A group of smiling students around a laptop in a lecture hall",
      fr: "Un groupe d'étudiants souriants autour d'un ordinateur dans un amphithéâtre",
    },
    credit: "Vitaly Gariev",
    sourceUrl: "https://unsplash.com/photos/diverse-group-of-students-gathered-around-a-laptop-8gAbl776pc0",
    licence: UNSPLASH,
    consent: "stock",
    position: "50% 30%",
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
