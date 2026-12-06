"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Download } from "lucide-react";
import portrait from "@/public/images/portrait/about.webp";
import { aboutCopy, profile } from "@/lib/content";
import { primaryCta } from "@/lib/constants";
import { easeExecutive } from "@/lib/motion";
import { ButtonLink } from "@/components/ui/button";
import { socialIcons } from "@/components/ui/social-icons";

export function AboutHero() {
  const reduce = useReducedMotion();
  const copy = aboutCopy.hero;
  const fade = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.7,
            ease: easeExecutive,
            delay: 0.1 + i * 0.08,
          },
        };

  return (
    <section
      aria-labelledby="about-hero-title"
      className="bg-spotlight relative overflow-hidden pb-14 pt-28 lg:pb-20 lg:pt-36"
    >
      <div className="container-site grid items-center gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
        <div>
          <motion.p {...fade(0)} className="eyebrow">
            {copy.eyebrow}
          </motion.p>
          <motion.h1
            {...fade(1)}
            id="about-hero-title"
            className="mt-4 text-[2.2rem] font-semibold leading-[1.1] tracking-[-0.02em] sm:text-5xl lg:text-[3.4rem]"
          >
            {copy.title}
          </motion.h1>
          <div className="mt-6 max-w-2xl space-y-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {copy.paragraphs.map((p, i) => (
              <motion.p
                key={i}
                {...fade(2 + i)}
                className={i === 0 ? "text-foreground" : undefined}
              >
                {p}
              </motion.p>
            ))}
          </div>
          <motion.div
            {...fade(4)}
            className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <ButtonLink href={primaryCta.href} size="lg">
              {primaryCta.label} <ArrowRight />
            </ButtonLink>
            <ButtonLink
              href={profile.resume}
              variant="secondary"
              size="lg"
              download
            >
              <Download /> Download CV
            </ButtonLink>
            <div className="flex gap-2 sm:ml-2">
              {profile.socials.map((s) => {
                const Icon = socialIcons[s.label];
                return (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="inline-flex size-11 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:border-accent hover:text-accent"
                  >
                    <Icon className="size-4" />
                  </a>
                );
              })}
            </div>
          </motion.div>
        </div>

        <motion.figure
          initial={reduce ? false : { opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: easeExecutive, delay: 0.2 }}
          className="relative order-first mx-auto w-full max-w-[380px] lg:order-none lg:mx-0 lg:ml-auto"
        >
          <div className="relative">
            <div
              aria-hidden
              className="absolute -left-3 -top-3 bottom-3 right-3 rounded-2xl border border-[color-mix(in_oklab,var(--accent)_55%,transparent)] sm:-left-4 sm:-top-4 sm:bottom-4 sm:right-4"
            />
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-[#0b1426] shadow-elevated">
              <Image
                src={portrait}
                alt={profile.images.portrait.alt}
                fill
                priority
                placeholder="blur"
                sizes="(min-width: 1024px) 380px, 80vw"
                className="object-cover object-[50%_25%]"
              />
            </div>
          </div>
          <figcaption className="mt-6 text-center text-sm text-muted-foreground lg:text-right">
            {profile.name} · {profile.location.base}
          </figcaption>
        </motion.figure>
      </div>
    </section>
  );
}
