"use client";

import { motion, useScroll, useSpring } from "framer-motion";

/** Thin gold bar under the navbar showing how far through the story the reader is. */
export function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="fixed inset-x-0 top-16 z-40 h-0.5 origin-left bg-accent lg:top-[72px]"
    />
  );
}
