"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Palette } from "lucide-react";
import { cn } from "@/lib/utils";
import { themes, defaultTheme } from "@/lib/themes";
import { transition } from "@/lib/motion";

const noopSubscribe = () => () => {};

function Swatch({ bg, accent, className }: { bg: string; accent: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("relative inline-block overflow-hidden rounded-full border border-black/10 dark:border-white/15", className)}
      style={{ background: `linear-gradient(135deg, ${bg} 0 55%, ${accent} 55% 100%)` }}
    />
  );
}

/** Theme picker: a button that opens a small menu of the five site themes. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  // false during SSR/hydration, true on the client: avoids a theme mismatch flash.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        rootRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = themes.find((t) => t.id === (mounted ? theme : defaultTheme)) ?? themes[0];

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Change theme (current: ${current.name})`}
        className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-2.5 lg:h-9 text-muted-foreground transition-colors hover:border-accent hover:text-foreground"
      >
        <Palette className="size-4" />
        <Swatch bg={current.swatch.bg} accent={current.swatch.accent} className="hidden size-4 min-[380px]:inline-block" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label="Site theme"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={transition.fast}
            className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-60 origin-top-right rounded-xl border border-border bg-card p-1.5 shadow-elevated"
          >
            <p className="px-2.5 pb-1.5 pt-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Theme
            </p>
            {themes.map((t) => {
              const active = t.id === current.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    setTheme(t.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
                    active ? "bg-muted" : "hover:bg-muted"
                  )}
                >
                  <Swatch bg={t.swatch.bg} accent={t.swatch.accent} className="size-6" />
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-foreground">{t.name}</span>
                    <span className="block text-xs text-muted-foreground">{t.description}</span>
                  </span>
                  {active && <Check className="size-4 text-accent" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
