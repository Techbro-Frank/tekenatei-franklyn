"use client";

import { motion, useReducedMotion } from "framer-motion";
import { chapters, journeyCopy } from "@/lib/content";
import { easeExecutive } from "@/lib/motion";

export function JourneyHero() {
  const reduce = useReducedMotion();
  const copy = journeyCopy.hero;
  const fade = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.75, ease: easeExecutive, delay: 0.1 + i * 0.1 },
        };

  return (
    <section aria-labelledby="journey-title" className="bg-spotlight relative overflow-hidden pb-12 pt-28 lg:pb-16 lg:pt-36">
      {/* Watermark years */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-4 top-20 select-none font-display text-[8rem] font-semibold leading-none text-[color-mix(in_oklab,var(--accent)_8%,transparent)] sm:text-[12rem] lg:text-[16rem]"
      >
        1999
      </span>

      <div className="container-site relative">
        <motion.p {...fade(0)} className="eyebrow">
          {copy.eyebrow}
        </motion.p>
        <motion.h1
          {...fade(1)}
          id="journey-title"
          className="mt-4 max-w-4xl text-[2.3rem] font-semibold leading-[1.08] tracking-[-0.02em] sm:text-5xl lg:text-[3.75rem]"
        >
          {copy.title}
        </motion.h1>
        <motion.p {...fade(2)} className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {copy.lead}
        </motion.p>

        {/* Chapter index */}
        <motion.nav {...fade(3)} aria-label="Chapters" className="mt-10 border-t border-border pt-6">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Chapters</p>
          <ol className="mt-4 flex flex-wrap gap-2">
            {chapters.map((c, i) => (
              <li key={c.id}>
                <a
                  href={`#${c.id}`}
                  className="group inline-flex items-center gap-2 rounded-full border border-border px-3.5 py-2 text-sm active:bg-muted sm:py-1.5 text-muted-foreground transition-colors hover:border-accent hover:text-foreground"
                >
                  <span className="nums font-display text-xs text-accent">{String(i + 1).padStart(2, "0")}</span>
                  {c.title}
                </a>
              </li>
            ))}
          </ol>
        </motion.nav>
      </div>
    </section>
  );
}
