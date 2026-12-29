"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon, ShieldAlertIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Reveal } from "@/components/Reveal";
import { DemoClip } from "@/components/DemoClip";
import { Photo } from "@/components/Photo";
import { photo } from "@/data/photos";
import { TypeText, typeDuration } from "@/components/TypeText";
import { LANDING, OFFICIAL_SOURCES, STAT_SOURCES, STEP_TASKS } from "@/components/landing/content";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";

const pad = "px-[max(1rem,env(safe-area-inset-left))]";
const eyebrow = "text-xs font-semibold tracking-widest uppercase";
const display = "font-display uppercase leading-[0.92] tracking-tight";
const card = "rounded-2xl border border-border bg-card p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0";
const cta = cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base font-semibold");
const two = (n: number) => String(n + 1).padStart(2, "0");

/** The "Real life here" cards, in order. Each shows only if its photo exists (data/photos.ts). */
const LIFE = [
  { id: "food", href: "/resources?c=food" },
  { id: "market", href: "/resources?c=african,world,budget" },
  { id: "papers", href: "/start" },
] as const;

function SectionHead({ num, kicker, title }: { num: string; kicker: string; title: React.ReactNode }) {
  return (
    <Reveal className="mb-10 flex flex-col gap-3 md:mb-14">
      <p className={cn(eyebrow, "text-brand")}>{num} — {kicker}</p>
      <h2 className={cn(display, "text-5xl sm:text-6xl lg:text-7xl")}>{title}</h2>
    </Reveal>
  );
}

export default function Landing() {
  const [lang] = useLang();
  const t = LANDING[lang];
  const steps = t.steps.items.map((s, i) => ({ ...s, task: STEP_TASKS[i] }));
  const heroPhoto = photo("hero");
  const closingPhoto = photo("closing");
  const life = LIFE.flatMap((c) => {
    const p = photo(c.id);
    return p ? [{ ...c, photo: p }] : [];
  });
  const showLife = life.length >= 2; // one photo on its own looks like a mistake
  // Section kickers count up; the photo section, when shown, is 02 and pushes the rest down.
  const num = (n: number) => two(n - 1 + (showLife && n > 1 ? 1 : 0));
  return (
    <>
      {/* ---------- 1. Hero ---------- */}
      <section
        className={cn("relative -mt-[calc(4rem+env(safe-area-inset-top))] flex min-h-svh items-end overflow-hidden bg-[#14193a] text-white", pad)}
        aria-labelledby="hero-title"
      >
        {heroPhoto ? (
          <>
            {/* The only photo on this page that loads early. On computers and tablets the photo is lifted so
                the faces sit above the headline; the gradient keeps white text at 4.5:1 or more. */}
            <div className="absolute inset-x-0 top-0 bottom-0 md:-top-[22%] lg:-top-[28%]">
              <Photo photo={heroPhoto} preload sizes="100vw" />
            </div>
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/65 to-black/55 md:via-black/55 md:to-black/35" />
          </>
        ) : (
          <>
            <Image src="/hero.jpg" alt="" fill preload sizes="100vw" className="object-cover object-center" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/30" />
          </>
        )}
        <div className="relative mx-auto w-full max-w-6xl pt-32 pb-16 md:pb-24">
          {/* No <Reveal> here: the first screen must be visible before JavaScript loads. CSS-only fade. */}
          <p className={cn(eyebrow, "hero-in mb-5 text-white/75")}>{t.hero.eyebrow}</p>
          {/* Types itself out; a new key on language change types the new text. */}
          <h1 key={lang} id="hero-title" className={cn(display, "text-6xl sm:text-7xl md:text-8xl lg:text-9xl")}>
            <TypeText text={t.hero.title1} start={150} />
            <br />
            <span className="text-brand-light"><TypeText text={t.hero.title2} start={150 + typeDuration(t.hero.title1) + 250} caret /></span>
          </h1>
          <p className="hero-in mt-6 max-w-xl text-lg text-white/85 md:text-xl" style={{ animationDelay: "160ms" }}>
            {t.hero.sub}
          </p>
          <div className="hero-in mt-8 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: "240ms" }}>
            <Link href="/start" className={cta}>
              {t.hero.ctaChecklist} <ArrowRightIcon data-icon="inline-end" />
            </Link>
            <Link
              href="/ask"
              className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "h-12 border-white/40 px-6 text-base font-semibold text-white ring-1 ring-white/40 hover:bg-white/10 hover:text-white")}
            >
              {t.hero.ctaAsk}
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Trust strip ---------- */}
      <section aria-label={t.trust.aria} className={cn("border-b border-border bg-muted/40 py-5", pad)}>
        <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:gap-6">
          <p className={cn(eyebrow, "shrink-0 text-muted-foreground")}>{t.trust.label}</p>
          <ul className="flex flex-wrap gap-2">
            {OFFICIAL_SOURCES.map((s) => (
              <li key={s.href}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center rounded-full border border-border bg-background px-4 text-sm font-medium transition-colors hover:border-brand hover:text-brand"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- 2. Steps ---------- */}
      <section id="steps" className={cn("scroll-mt-20 py-20 md:py-28", pad)}>
        <div className="mx-auto max-w-6xl">
          <SectionHead num={num(1)} kicker={t.steps.kicker} title={<>{t.steps.title[0]}<br className="sm:hidden" /> {t.steps.title[1]}</>} />

          {/* Desktop / tablet: cards */}
          <ol className="hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-6">
            {steps.map((s, i) => (
              <Reveal as="li" key={s.task} index={i} className={cn(i < 2 ? "lg:col-span-3" : "lg:col-span-2")}>
                <article className={cn(card, "flex h-full flex-col gap-3")}>
                  <div className="flex items-baseline justify-between">
                    <p className={cn(eyebrow, "text-muted-foreground")}>{t.steps.step} {two(i)}</p>
                    <span aria-hidden className="font-display text-5xl leading-none text-brand">{two(i)}</span>
                  </div>
                  <h3 className="text-xl font-semibold">{s.title}</h3>
                  <p className="text-lg leading-snug font-bold">{s.slogan}</p>
                  <p className="text-sm text-muted-foreground">{s.text}</p>
                  <Link href={`/timeline?task=${s.task}`} className="mt-auto inline-flex min-h-11 items-center gap-1 pt-2 text-sm font-semibold text-brand hover:underline">
                    {t.steps.open} <ArrowRightIcon className="size-4" />
                  </Link>
                </article>
              </Reveal>
            ))}
          </ol>

          {/* Mobile: accordion */}
          <Reveal className="md:hidden">
            <Accordion className="rounded-2xl border border-border bg-card px-4">
              {steps.map((s, i) => (
                <AccordionItem key={s.task} value={s.task}>
                  <AccordionTrigger>
                    <span className="flex gap-4">
                      <span aria-hidden className="w-10 shrink-0 font-display text-4xl leading-none text-brand">{two(i)}</span>
                      <span className="flex flex-col gap-1">
                        <span className={cn(eyebrow, "text-muted-foreground")}>{t.steps.step} {two(i)}</span>
                        <span className="text-lg font-semibold">{s.title}</span>
                        <span className="text-sm font-bold">{s.slogan}</span>
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pl-14">
                    <p className="text-sm text-muted-foreground">{s.text}</p>
                    <Link href={`/timeline?task=${s.task}`} className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand">
                      {t.steps.open} <ArrowRightIcon className="size-4" />
                    </Link>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </div>
      </section>

      {/* ---------- Real life here (photo cards, only with 2+ photos) ---------- */}
      {showLife && (
        <section id="life" aria-labelledby="life-title" className={cn("scroll-mt-20 pb-20 md:pb-28", pad)}>
          <div className="mx-auto max-w-6xl">
            <Reveal className="mb-10 flex flex-col gap-3 md:mb-14">
              <p className={cn(eyebrow, "text-brand")}>{num(2)} — {t.life.kicker}</p>
              <h2 id="life-title" className={cn(display, "text-5xl sm:text-6xl lg:text-7xl")}>{t.life.title[0]}<br className="sm:hidden" /> {t.life.title[1]}</h2>
            </Reveal>
            <ul className={cn("grid gap-4", life.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2")}>
              {life.map((c, i) => (
                <Reveal as="li" key={c.id} index={i}>
                  <Link
                    href={c.href}
                    className="group/photo relative flex aspect-[4/5] items-end overflow-hidden rounded-3xl bg-[#14193a] text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:aspect-[3/4]"
                  >
                    <Photo photo={c.photo} decorative zoom sizes={life.length === 3 ? "(min-width: 1152px) 368px, (min-width: 768px) 33vw, 100vw" : "(min-width: 1152px) 560px, (min-width: 768px) 50vw, 100vw"} />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                    <span className="relative flex flex-col gap-1.5 p-6">
                      <span className="flex items-center gap-2 text-2xl font-semibold">
                        {t.life.cards[c.id].title}
                        <ArrowRightIcon aria-hidden className="size-5 shrink-0 transition-transform motion-safe:group-hover/photo:translate-x-0.5" />
                      </span>
                      <span className="text-white/90">{t.life.cards[c.id].text}</span>
                    </span>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ---------- 3. Numbers ---------- */}
      <section id="numbers" className={cn("scroll-mt-20 bg-muted/40 py-20 md:py-28", pad)}>
        <div className="mx-auto max-w-6xl">
          <SectionHead num={num(2)} kicker={t.numbers.kicker} title={t.numbers.title} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.numbers.items.map((s, i) => (
              <Reveal key={s.label} index={i}>
                <div className={cn(card, "flex h-full flex-col gap-2")}>
                  <p className={cn(eyebrow, "text-muted-foreground")}>{s.label}</p>
                  <p className="font-display text-5xl leading-none whitespace-nowrap text-brand lg:text-4xl xl:text-5xl">{s.figure}</p>
                  <p className="text-sm text-muted-foreground">{s.context}</p>
                  <a href={STAT_SOURCES[i]} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex min-h-11 items-center gap-1 text-xs font-medium underline underline-offset-2">
                    {t.numbers.source} <ArrowUpRightIcon className="size-3" />
                  </a>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-6 text-xs text-muted-foreground">{t.numbers.checked(t.numbers.checkedDate)}</p>
        </div>
      </section>

      {/* ---------- 4. Scams ---------- */}
      <section id="scams" className={cn("scroll-mt-20 py-20 md:py-28", pad)}>
        <div className="mx-auto max-w-6xl">
          <SectionHead num={num(3)} kicker={t.scams.kicker} title={<>{t.scams.title[0]}<br className="sm:hidden" /> {t.scams.title[1]}</>} />

          <div className="md:grid md:grid-cols-[minmax(0,1fr)_14rem] md:items-start md:gap-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-8">
          {/* The clip: beside the cards on tablets and computers, above the accordion on phones. */}
          <Reveal className="mx-auto mb-8 w-full max-w-60 md:order-last md:mb-0 md:max-w-none">
            <DemoClip />
          </Reveal>

          <div className="hidden gap-4 md:grid lg:grid-cols-3">
            {t.scams.items.map((s, i) => (
              <Reveal key={i} index={i}>
                <article className={cn(card, "flex h-full flex-col gap-3")}>
                  <ShieldAlertIcon aria-hidden className="size-8 text-destructive" />
                  <h3 className="text-xl font-semibold">{s.title}</h3>
                  <p className="text-lg leading-snug font-bold">{s.slogan}</p>
                  <p className="text-sm text-muted-foreground">{s.text}</p>
                  <Link href="/scam" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "mt-auto h-11 font-semibold")}>
                    {t.scams.cta}
                  </Link>
                </article>
              </Reveal>
            ))}
          </div>

          <Reveal className="md:hidden">
            <Accordion className="rounded-2xl border border-border bg-card px-4">
              {t.scams.items.map((s, i) => (
                <AccordionItem key={i} value={`scam-${i}`}>
                  <AccordionTrigger>
                    <span className="flex gap-4">
                      <ShieldAlertIcon aria-hidden className="mt-1 size-6 shrink-0 text-destructive" />
                      <span className="flex flex-col gap-1">
                        <span className="text-lg font-semibold">{s.title}</span>
                        <span className="text-sm font-bold">{s.slogan}</span>
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="flex flex-col gap-3 pl-10">
                    <p className="text-sm text-muted-foreground">{s.text}</p>
                    <Link href="/scam" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 font-semibold")}>
                      {t.scams.cta}
                    </Link>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
          </div>
        </div>
      </section>

      {/* ---------- 5. Ask ---------- */}
      <section id="ask" className={cn("scroll-mt-20 border-t border-border bg-muted/40 py-20 md:py-28", pad)}>
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-end">
          <div>
            <SectionHead num={num(4)} kicker={t.ask.kicker} title={<>{t.ask.title[0]}<br />{t.ask.title[1]}</>} />
            <Reveal className="-mt-4 flex flex-col gap-6">
              <p className="max-w-lg text-lg text-muted-foreground">
                {t.ask.text}
              </p>
              <Link href="/ask" className={cn(cta, "self-start")}>
                {t.ask.cta} <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Reveal>
          </div>
          <ul className="flex flex-col gap-3">
            {t.ask.examples.map((q, i) => (
              <Reveal as="li" key={q} index={i}>
                <Link
                  href={`/ask?q=${encodeURIComponent(q)}`}
                  className="group/q flex min-h-11 items-center justify-between gap-3 rounded-2xl rounded-bl-sm border border-border bg-background px-5 py-4 text-base transition-colors hover:border-brand focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <span>“{q}”</span>
                  <ArrowRightIcon aria-hidden className="size-4 shrink-0 text-brand transition-transform group-hover/q:translate-x-0.5" />
                </Link>
              </Reveal>
            ))}
            <Reveal as="li" index={t.ask.examples.length}>
              <p className="text-xs text-muted-foreground">{t.ask.privacy}</p>
            </Reveal>
          </ul>
        </div>
      </section>

      {/* ---------- 6. Closing CTA ---------- */}
      <section className={cn("relative overflow-hidden bg-brand py-24 text-brand-foreground md:py-32", pad)}>
        {closingPhoto && (
          <>
            <Photo photo={closingPhoto} decorative sizes="100vw" />
            <div aria-hidden className="absolute inset-0 bg-brand/85" />
          </>
        )}
        <Reveal className="relative mx-auto flex max-w-6xl flex-col gap-8">
          <h2 className={cn(display, "text-6xl sm:text-7xl lg:text-9xl")}>
            {t.closing.title[0]}
            <br />
            {t.closing.title[1]}
          </h2>
          <p className="max-w-xl text-lg opacity-90">{t.closing.text}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/start" className={cn(buttonVariants({ size: "lg" }), "h-12 bg-white px-6 text-base font-semibold text-black hover:bg-white/90")}>
              {t.closing.ctaChecklist} <ArrowRightIcon data-icon="inline-end" />
            </Link>
            <Link href="/ask" className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "h-12 px-6 text-base font-semibold ring-1 ring-current hover:bg-white/10 hover:text-current")}>
              {t.closing.ctaAsk}
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
