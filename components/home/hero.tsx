"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, MapPin } from "lucide-react";
import heroPortrait from "@/public/images/portrait/hero.webp";
import { profile, stats, currentRoles } from "@/lib/content";
import { primaryCta } from "@/lib/constants";
import { easeExecutive } from "@/lib/motion";
import { ButtonLink } from "@/components/ui/button";
import { StatusDot } from "@/components/ui/badge";
import { TypedText } from "@/components/ui/typed-text";

/** Lead with the product role, then the operating roles. */
const ROLE_ORDER = ["anli-lead-pm", "avac-procurement-operations", "caades-it-bd"];
const heroRoles = [...currentRoles].sort((a, b) => ROLE_ORDER.indexOf(a.id) - ROLE_ORDER.indexOf(b.id));

const item = {
  hidden: { opacity: 0, y: 18 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: easeExecutive, delay: 0.15 + i * 0.09 },
  }),
};

export function Hero() {
  const reduce = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  // Gentle parallax on the portrait as the hero scrolls away.
  const portraitY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 60]);

  const anim = (i: number) =>
    reduce ? {} : { variants: item, custom: i, initial: "hidden" as const, animate: "visible" as const };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-title"
      className="bg-spotlight relative overflow-hidden pb-14 pt-24 sm:pt-28 lg:flex lg:min-h-[100svh] lg:items-center lg:pb-16 lg:pt-28"
    >
      {/* Fine architectural grid, faded towards the edges */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_70%_60%_at_60%_40%,black,transparent_75%)]"
      />

      <div className="container-site relative grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.08fr_0.92fr]">
        {/* ── Copy ── (phones: portrait → copy → roles; desktop: copy + roles left, portrait right) */}
        <div className="max-w-2xl lg:col-start-1 lg:row-start-1 lg:self-end">
          <motion.p
            {...anim(0)}
            className="flex w-fit items-center gap-2.5 rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-xs font-medium text-muted-foreground"
          >
            <StatusDot />
            {profile.availability.open ? "Open to opportunities & collaborations" : "Currently fully booked"}
          </motion.p>

          <motion.p {...anim(1)} className="eyebrow mt-8">
            {profile.brand}
          </motion.p>

          <motion.h1
            {...anim(2)}
            id="hero-title"
            className="mt-4 text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.025em] text-foreground sm:text-6xl lg:text-[4.25rem]"
          >
            {profile.name}
          </motion.h1>

          <motion.p
            {...anim(3)}
            className="mt-3 font-display text-2xl font-medium italic leading-snug text-accent [container-type:inline-size] sm:text-3xl lg:text-[2.1rem]"
          >
            <TypedText words={profile.titles} />
          </motion.p>

          <motion.p
            {...anim(4)}
            className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
          >
            {profile.mission}
          </motion.p>

          <motion.div {...anim(5)} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={primaryCta.href} size="lg">
              {primaryCta.label} <ArrowRight />
            </ButtonLink>
            <ButtonLink href="/work" variant="secondary" size="lg">
              View my work
            </ButtonLink>
          </motion.div>

        </div>

        {/* ── Portrait ── */}
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1, ease: easeExecutive, delay: 0.2 }}
          className="relative order-first mx-auto w-full max-w-[460px] lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:ml-auto"
        >
          {/* Gold offset frame */}
          <div
            aria-hidden
            className="absolute -bottom-3 -right-3 left-3 top-3 rounded-2xl border border-[color-mix(in_oklab,var(--accent)_55%,transparent)] sm:-bottom-4 sm:-right-4 sm:left-4 sm:top-4"
          />

          <motion.div
            style={{ y: portraitY }}
            className="relative overflow-hidden rounded-2xl border border-border bg-[#0b1426] shadow-elevated"
          >
            <div className="relative aspect-[4/5]">
              {/* Zoomed around the subject: the original has generous headroom. */}
              <Image
                src={heroPortrait}
                alt={profile.images.hero.alt}
                fill
                priority
                placeholder="blur"
                sizes="(min-width: 640px) 460px, 92vw"
                className="origin-[52%_60%] scale-[1.22] object-cover"
              />
            </div>

            {/* Legibility gradient for the overlay card */}
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/70 to-transparent" />

            <p className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md">
              <MapPin className="size-3.5" /> Lagos · Dubai
            </p>

            {/* Stats card */}
            <dl className="absolute inset-x-4 bottom-4 grid grid-cols-2 divide-x divide-white/15 rounded-xl border border-white/15 bg-black/40 py-3.5 text-white backdrop-blur-md">
              {stats.slice(0, 2).map((s) => (
                // dt precedes dd in the DOM; flex-col-reverse shows the number on top.
                <div key={s.label} className="flex flex-col-reverse px-4">
                  <dt className="mt-1.5 text-[0.72rem] leading-snug text-white/75">{s.label}</dt>
                  <dd className="nums font-display text-2xl font-semibold leading-none text-[#e2c47c]">{s.value}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        </motion.div>

        {/* Current roles */}
        <motion.div {...anim(6)} className="max-w-2xl border-t border-border pt-6 lg:col-start-1 lg:row-start-2 lg:self-start">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Currently</p>
          <ul className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-3">
            {heroRoles.map((role) => (
              <li key={role.id} className="min-w-0">
                <p className="font-display text-[1.05rem] font-semibold leading-tight text-foreground">
                  {role.company.name}
                </p>
                <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{role.shortTitle ?? role.title}</p>
                <p className="mt-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-accent">
                  {role.company.industry}
                </p>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}
