import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { initialRotation, isMoving, isRunning, onScreen, rotate, type RotationAction, type RotationState } from "../components/rotation.ts";
import { HERO_SLIDES, LANDING, SLIDE_SECONDS, STORIES, STORY_FALLBACK_SECONDS } from "../components/landing/content.ts";

// Node can't import .jpg files: stand in for them the way Next.js does, and remember whether the file exists.
registerHooks({
  load(url, context, next) {
    if (/\.(jpe?g|png|webp)$/i.test(url)) {
      const path = fileURLToPath(url);
      return { format: "module", shortCircuit: true, source: `export default ${JSON.stringify({ src: path, width: 1, height: 1, exists: existsSync(path) })};` };
    }
    return next(url, context);
  },
});
const { photo } = await import("../data/photos.ts");

const run = (s: RotationState, ...actions: RotationAction[]) => actions.reduce(rotate, s);
const publicFile = (p: string) => existsSync(fileURLToPath(new URL(`../public${p}`, import.meta.url)));

// ---------- Rotation ----------

test("rotation: next and previous wrap around", () => {
  const s = initialRotation(4);
  assert.equal(run(s, { type: "next" }).index, 1);
  assert.equal(run(s, { type: "next" }, { type: "next" }, { type: "next" }, { type: "next" }).index, 0);
  assert.equal(run(s, { type: "prev" }).index, 3);
  assert.equal(run(s, { type: "go", index: 2 }, { type: "prev" }).index, 1);
  assert.equal(run(s, { type: "go", index: 5 }).index, 1);
});

test("rotation: keyboard focus stops it until Play, and short pauses don't", () => {
  const s = initialRotation(4);
  assert.ok(isRunning(s));
  const focused = run(s, { type: "keyboardFocus" });
  assert.ok(!isMoving(focused) && !isRunning(focused));
  // Going off screen and coming back: still stopped.
  const later = run(focused, { type: "visible", on: false }, { type: "visible", on: true }, { type: "next" });
  assert.ok(!isRunning(later), "stays stopped after focus");
  assert.equal(later.index, 1, "clicking a label still changes the item");
  assert.ok(isRunning(run(later, { type: "play" })), "Play restarts it");
  // The tab hidden, the story card completely off screen, a long press: paused for a moment, not stopped.
  for (const a of [{ type: "tabHidden", on: true }, { type: "visible", on: false }, { type: "hold", on: true }] as RotationAction[]) {
    const p = run(s, a);
    assert.ok(isMoving(p) && !isRunning(p), a.type);
  }
  assert.ok(!isRunning(run(s, { type: "pause" })));
  assert.ok(isRunning(run(s, { type: "pause" }, { type: "play" })));
});

test("rotation: the hero keeps running off screen; the card pauses only when completely off screen", () => {
  // The hero doesn't watch the screen: it counts as on screen whatever the observer says.
  assert.equal(onScreen(false), true);
  assert.equal(onScreen(false, { isIntersecting: false }), true);
  // The card: any part showing is enough; none showing pauses it.
  assert.equal(onScreen(true, { isIntersecting: true }), true);
  assert.equal(onScreen(true, { isIntersecting: false }), false);
  assert.equal(onScreen(true), false, "nothing starts below the fold before the first report");
  const hero = { ...initialRotation(4), visible: onScreen(false) };
  assert.ok(isRunning(hero), "the hero runs from the start, wherever the page is scrolled");
});

test("rotation: the hero never pauses because of scrolling, and the card plays while any part shows", () => {
  const src = (p: string) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
  assert.match(src("components/landing/Hero.tsx"), /useRotation<HTMLElement>\(HERO_SLIDES\.length, \{ pauseOffScreen: false \}\)/);
  assert.match(src("components/StoryCard.tsx"), /useRotation<HTMLElement>\(STORIES\.length, \{ pauseOffScreen: true \}\)/);
  const hook = src("components/useRotation.ts");
  assert.match(hook, /if \(pauseOffScreen && ref\.current/, "only an item that pauses off screen is observed");
  assert.match(hook, /\{ threshold: 0 \}/, "the card pauses only when no part of it shows");
  assert.doesNotMatch(hook, /intersectionRatio/, "no share-of-the-item rule any more");
  // Still there: the tab hidden pauses, keyboard focus stops, reduced motion and data saver stay still.
  assert.match(hook, /visibilitychange/);
  assert.match(hook, /:focus-visible/);
  assert.match(hook, /prefers-reduced-motion: reduce/);
  assert.match(hook, /saveData/);
});

test("rotation: the mouse never pauses it, and a click on a name or a dot carries on from there", () => {
  const s = initialRotation(4);
  assert.ok(!("hover" in s), "no hover state");
  for (const i of [2, 0, 3]) {
    const after = run(s, { type: "next" }, { type: "go", index: i });
    assert.equal(after.index, i);
    assert.ok(isMoving(after) && isRunning(after), `still running after a click on item ${i + 1}`);
  }
});

test("rotation: with reduced motion or data saver it never moves by itself, only after Play", () => {
  const still = initialRotation(4, false);
  assert.ok(!isMoving(still) && !isRunning(still));
  assert.equal(run(still, { type: "next" }).index, 1, "a click still changes the item");
  assert.ok(isRunning(run(still, { type: "play" })));
});

// ---------- Slides and stories ----------

test("every hero slide has both languages and a picture that exists", () => {
  assert.equal(SLIDE_SECONDS, 7);
  for (const lang of ["en", "fr"] as const) {
    const slides = LANDING[lang].hero.slides;
    assert.equal(slides.length, HERO_SLIDES.length, lang);
    for (const s of slides) {
      for (const text of [s.label, s.eyebrow, s.title[0], s.title[1], s.sub, s.cta]) assert.ok(text.trim(), `${lang}: ${s.label}`);
      // The market photo is a stock photo: no slide may present it as Lille or Roubaix.
      assert.doesNotMatch([s.eyebrow, ...s.title, s.sub].join(" "), /Lille|Roubaix/, `${lang}: ${s.label}`);
    }
  }
  // Pictures only: every slide has a photo, and no video or poster.
  for (const s of HERO_SLIDES) {
    const p = photo(s.photo);
    assert.ok(p, `${s.id}: no photo in slot ${s.photo}`);
    assert.ok((p.src as unknown as { exists: boolean }).exists, `${s.id}: ${s.photo} file missing`);
    assert.ok(!("poster" in s) && !("video" in s), `${s.id}: pictures only`);
    assert.match(s.href, /^\//);
  }
  assert.deepEqual(HERO_SLIDES.map((s) => s.photo), ["hero", "market", "street", "ask"]);
  assert.deepEqual(HERO_SLIDES.map((s) => s.href), ["/ask", "/resources?c=african,world,budget", "/scam", "/ask"]);
  // The market photo was taken in Uganda: it never carries a place.
  assert.equal(photo("market")?.place, undefined);
  // The AI-edited student photo: labelled, extra dark, and cropped to the wall on phones.
  const ask = HERO_SLIDES.find((s) => s.id === "ask");
  assert.ok(ask && photo(ask.photo)?.aiEdited && ask.extraDark && ask.phonePosition);
  for (const lang of ["en", "fr"] as const) assert.ok(LANDING[lang].hero.aiEdited.trim(), lang);
  assert.notEqual(LANDING.en.hero.aiEdited, LANDING.fr.hero.aiEdited);
});

test("every story has both languages, a clip and a poster that exist", () => {
  assert.equal(STORY_FALLBACK_SECONDS, 6);
  for (const lang of ["en", "fr"] as const) {
    const t = LANDING[lang].stories;
    assert.equal(t.items.length, STORIES.length, lang);
    for (const it of t.items) for (const text of [it.title, it.text, it.cta]) assert.ok(text.trim(), lang);
  }
  assert.match(LANDING.fr.stories.clipNote, /anglais/, "the French note says the clips are in English");
  for (const s of STORIES) {
    assert.ok(publicFile(s.src), `${s.src} missing`);
    assert.ok(publicFile(s.poster), `${s.poster} missing`);
    assert.ok(s.seconds > 0);
  }
  assert.deepEqual(STORIES.map((s) => s.href), ["/start", "/start", "/scam", "/resources?c=food"]);
  // Landscape clips: one entry per story, so swapping in a student's video is a change to that entry.
  for (const s of STORIES) {
    assert.match(s.src, /^\/media\/[a-z-]+-wide\.mp4$/, s.id);
    assert.equal(s.poster, s.src.replace(/\.mp4$/, "-poster.jpg"), s.id);
  }
});

test("the status card comes directly under the hero, before the sources strip and the steps", () => {
  const page = readFileSync(fileURLToPath(new URL("../app/(site)/page.tsx", import.meta.url)), "utf8");
  const at = (s: string) => {
    const i = page.indexOf(s);
    assert.ok(i >= 0, `${s} not found`);
    return i;
  };
  assert.ok(at("<Hero />") < at("<StoryCard") && at("<StoryCard") < at("Trust strip") && at("Trust strip") < at('id="steps"'));
  // No heading or section number of its own: the steps are section 01 again.
  assert.doesNotMatch(page, /num\("stories"\)/);
  assert.match(page, /const order = \["steps",/);
  for (const lang of ["en", "fr"] as const) assert.ok(!("title" in LANDING[lang].stories) && LANDING[lang].stories.region.trim(), lang);
});

// ---------- Wording ----------

test("the headline stays, with one line saying the app goes on after the first 90 days", () => {
  assert.deepEqual(LANDING.en.hero.slides[0].title, ["Survive France.", "Your first 90 days."]);
  assert.deepEqual(LANDING.fr.hero.slides[0].title, ["Réussir en France.", "Vos 90 premiers jours."]);
  assert.match(LANDING.en.hero.slides[0].after ?? "", /90 days.*after/);
  assert.match(LANDING.fr.hero.slides[0].after ?? "", /90 premiers jours.*après/);
  // Only the first slide carries it.
  for (const lang of ["en", "fr"] as const) assert.ok(LANDING[lang].hero.slides.slice(1).every((s) => !s.after), lang);
});

test("the homepage makes no 'no account needed' claim; the guest button stays on the sign-in screen", () => {
  const all = JSON.stringify(LANDING);
  assert.doesNotMatch(all, /no account|without an account|sans compte/i);
  const login = readFileSync(fileURLToPath(new URL("../app/login/login.copy.ts", import.meta.url)), "utf8");
  assert.match(login, /guestCta: "Continue without an account"/);
  assert.match(login, /guestCta: "Continuer sans compte"/);
});
