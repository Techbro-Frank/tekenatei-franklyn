"use client";

import * as React from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { fadeUp, inView, stagger as staggerVariants } from "@/lib/motion";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  variants?: Variants;
  delay?: number;
  as?: "div" | "section" | "li" | "ul" | "article" | "span" | "p";
}

/** Fades content up as it scrolls into view. Static when the visitor prefers reduced motion. */
export function Reveal({ children, className, variants = fadeUp, delay = 0, as = "div" }: RevealProps) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  if (reduce) {
    const Static = as;
    return <Static className={className}>{children}</Static>;
  }
  return (
    <Comp className={className} initial="hidden" whileInView="visible" viewport={inView} variants={withDelay(variants, delay)}>
      {children}
    </Comp>
  );
}

/** Variant-level transitions override the `transition` prop, so the delay is merged into the variant. */
function withDelay(variants: Variants, delay: number): Variants {
  if (!delay || typeof variants.visible !== "object") return variants;
  const visible = variants.visible as { transition?: object };
  return { ...variants, visible: { ...visible, transition: { ...visible.transition, delay } } };
}

/** Staggers its <RevealItem> children into view. */
export function RevealGroup({
  children,
  className,
  gap = 0.08,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  gap?: number;
  as?: "div" | "ul" | "ol";
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  if (reduce) {
    const Static = as;
    return <Static className={className}>{children}</Static>;
  }
  return (
    <Comp className={className} initial="hidden" whileInView="visible" viewport={inView} variants={staggerVariants(gap)}>
      {children}
    </Comp>
  );
}

export function RevealItem({
  children,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "li" | "article";
}) {
  const Comp = motion[as];
  return (
    <Comp className={className} variants={fadeUp}>
      {children}
    </Comp>
  );
}
