import type { Transition, Variants } from "framer-motion";

/** Calm, decelerating curve: confident, never bouncy. */
export const easeExecutive = [0.22, 1, 0.36, 1] as const;

export const transition = {
  base: { duration: 0.6, ease: easeExecutive } satisfies Transition,
  fast: { duration: 0.35, ease: easeExecutive } satisfies Transition,
  slow: { duration: 0.9, ease: easeExecutive } satisfies Transition,
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: transition.base },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: transition.base },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.97 },
  visible: { opacity: 1, scale: 1, transition: transition.slow },
};

export const stagger = (staggerChildren = 0.08, delayChildren = 0): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren, delayChildren } },
});

/** Shared viewport settings for scroll reveals. */
export const inView = { once: true, margin: "0px 0px -12% 0px" } as const;
