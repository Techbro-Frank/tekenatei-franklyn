"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { easeExecutive } from "@/lib/motion";

/**
 * Counts up to a value like "100+" or "6+" when scrolled into view.
 * The real value is always in the accessible text; only the visual digits animate.
 */
export function CountUp({ value, className, duration = 1.6 }: { value: string; className?: string; duration?: number }) {
  const match = value.match(/^(\D*)(\d+)(.*)$/);
  const prefix = match?.[1] ?? "";
  const target = match ? Number(match[2]) : 0;
  const suffix = match?.[3] ?? "";
  const numeric = match !== null;

  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState<number | null>(null);

  useEffect(() => {
    if (!numeric || reduce || !inView) return;
    const controls = animate(0, target, {
      duration,
      ease: easeExecutive,
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, reduce, target, duration, numeric]);

  // Before the animation starts (and during SSR) show the final value, so nothing ever reads "0".
  const shown = display ?? target;

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{value}</span>
      <span aria-hidden>{numeric ? `${prefix}${shown}${suffix}` : value}</span>
    </span>
  );
}
