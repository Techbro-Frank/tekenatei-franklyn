"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * A word to type. `fit: true` lets an unusually long phrase shrink (only as much as needed)
 * so it always stays on one line, while the other words keep the full size.
 */
export type TypedWord = string | { text: string; fit?: boolean };

const textOf = (w: TypedWord) => (typeof w === "string" ? w : w.text);
const fits = (w: TypedWord) => typeof w !== "string" && !!w.fit;

/**
 * Font size for "fit" words: the normal size, capped so the phrase fits the container width.
 * Needs an ancestor with `container-type: inline-size`; --fit-em is the phrase's width in ems.
 */
const fitStyle: CSSProperties = { fontSize: "min(1em, calc(100cqi / var(--fit-em, 22)))" };

interface TypedTextProps {
  words: readonly TypedWord[];
  className?: string;
  /** ms per character typed */
  typeSpeed?: number;
  /** ms per character deleted */
  deleteSpeed?: number;
  /** ms to hold a finished word */
  hold?: number;
}

/**
 * Types each word character by character, holds, deletes, then moves on.
 * Every word is laid out invisibly in the same cell, so the reserved space always matches
 * the widest/tallest word and the layout never jumps.
 * Screen readers get the full list once; reduced-motion visitors see the first word.
 */
export function TypedText({ words, className, typeSpeed = 70, deleteSpeed = 35, hold = 1900 }: TypedTextProps) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const current = words[index % words.length];
  const word = textOf(current);

  useEffect(() => {
    if (reduce) return;
    let delay = deleting ? deleteSpeed : typeSpeed;
    if (!deleting && length === word.length) delay = hold;
    if (deleting && length === 0) delay = 350;

    const t = setTimeout(() => {
      if (!deleting && length === word.length) setDeleting(true);
      else if (deleting && length === 0) {
        setDeleting(false);
        setIndex((i) => (i + 1) % words.length);
      } else setLength((l) => l + (deleting ? -1 : 1));
    }, delay);
    return () => clearTimeout(t);
  }, [reduce, deleting, length, word, words.length, typeSpeed, deleteSpeed, hold]);

  // Measure the "fit" phrases in the real font and expose their width (in ems) as --fit-em.
  const measure = useCallback(
    (el: HTMLSpanElement | null) => {
      if (!el) return;
      const fitTexts = words.filter(fits).map(textOf);
      if (fitTexts.length === 0) return;
      // Measured in the live DOM at the real size: Fraunces adjusts its letterforms by
      // optical size, so canvas/other-size measurements come out too narrow.
      const run = () => {
        const fontPx = parseFloat(getComputedStyle(el).fontSize);
        const probe = document.createElement("span");
        probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0";
        el.appendChild(probe);
        let widest = 0;
        for (const t of fitTexts) {
          probe.textContent = t;
          widest = Math.max(widest, probe.getBoundingClientRect().width);
        }
        probe.remove();
        // in ems, plus room for the typing cursor and a small safety margin
        el.style.setProperty("--fit-em", (widest / fontPx + 0.35).toFixed(3));
      };
      run();
      document.fonts?.ready.then(run);
    },
    [words]
  );

  const firstShown = textOf(words[0]);
  const shown = reduce ? firstShown : word.slice(0, length);
  const shownFits = reduce ? fits(words[0]) : fits(current);

  return (
    <span ref={measure} className={cn("inline-grid max-w-full align-bottom", className)}>
      <span className="sr-only">{words.map(textOf).join(", ")}</span>
      {/* Space reservation: every word, invisible, stacked in one cell. */}
      {words.map((w) => (
        <span
          key={textOf(w)}
          aria-hidden
          className="invisible col-start-1 row-start-1 whitespace-nowrap"
          style={fits(w) ? fitStyle : undefined}
        >
          {textOf(w)}
        </span>
      ))}
      <span aria-hidden className="col-start-1 row-start-1 self-end whitespace-nowrap" style={shownFits ? fitStyle : undefined}>
        {shown}
        <span className="ml-0.5 inline-block w-[0.08em] translate-y-[0.08em] animate-[blink_1.1s_steps(1)_infinite] bg-current align-baseline">
          &nbsp;
        </span>
      </span>
    </span>
  );
}
