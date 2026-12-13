"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Briefcase,
  CodeXml,
  Megaphone,
  ShieldCheck,
  Ship,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import { skillFields, type SkillFieldId } from "@/lib/content/skills";
import { cn } from "@/lib/utils";

const icons: Record<SkillFieldId, LucideIcon> = {
  engineering: CodeXml,
  "ai-security": ShieldCheck,
  product: Waypoints,
  business: Briefcase,
  operations: Ship,
  leadership: Megaphone,
};

const ease = [0.22, 1, 0.36, 1] as const;

export function SkillExplorer() {
  const [active, setActive] = React.useState<SkillFieldId>(skillFields[0].id);
  const reduce = useReducedMotion();
  const tabRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const sectionRef = React.useRef<HTMLDivElement>(null);

  // Deep links: /skills#engineering opens that field.
  React.useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (skillFields.some((f) => f.id === id)) setActive(id as SkillFieldId);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  // Keep the active tab visible in the scrollable tab bar (mobile).
  React.useEffect(() => {
    tabRefs.current[active]?.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" });
  }, [active, reduce]);

  const select = (id: SkillFieldId, focus = false) => {
    setActive(id);
    history.replaceState(null, "", `#${id}`);
    if (focus) tabRefs.current[id]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = skillFields.findIndex((f) => f.id === active);
    const last = skillFields.length - 1;
    const next =
      e.key === "ArrowRight" ? (i === last ? 0 : i + 1)
      : e.key === "ArrowLeft" ? (i === 0 ? last : i - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    select(skillFields[next].id, true);
  };

  const field = skillFields.find((f) => f.id === active)!;
  const Icon = icons[field.id];
  const count = field.categories.reduce((n, c) => n + c.skills.length, 0);

  return (
    <div ref={sectionRef}>
      {/* Tab bar: sticks under the navbar while browsing a field. */}
      <div className="sticky top-16 z-20 -mx-4 border-b border-border bg-background/90 px-4 backdrop-blur-md sm:-mx-6 sm:px-6 lg:top-[72px] lg:mx-0 lg:px-0">
        <div
          role="tablist"
          aria-label="Skill fields"
          onKeyDown={onKeyDown}
          className="-mb-px flex gap-1 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {skillFields.map((f) => {
            const selected = f.id === active;
            const TabIcon = icons[f.id];
            return (
              <button
                key={f.id}
                ref={(el) => {
                  tabRefs.current[f.id] = el;
                }}
                role="tab"
                type="button"
                id={`tab-${f.id}`}
                aria-selected={selected}
                aria-controls={`panel-${f.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(f.id)}
                className={cn(
                  "relative inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:py-2",
                  selected ? "text-accent-foreground" : "text-muted-foreground hover:text-foreground active:bg-muted"
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="skill-tab-pill"
                    aria-hidden
                    className="absolute inset-0 rounded-full bg-accent"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
                  />
                )}
                <TabIcon className="relative size-4" />
                <span className="relative">{f.tab}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={field.id}
          role="tabpanel"
          id={`panel-${field.id}`}
          aria-labelledby={`tab-${field.id}`}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: reduce ? 0.15 : 0.35, ease }}
          className="pt-8 sm:pt-10"
        >
          {/* Field intro */}
          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-lg border border-border bg-card text-accent">
                  <Icon className="size-5" />
                </span>
                <span className="nums text-sm text-muted-foreground">
                  {count} skills · {field.categories.length} areas
                </span>
              </div>
              <h2 className="mt-5 text-3xl font-semibold leading-tight sm:text-4xl">{field.title}</h2>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">{field.summary}</p>
            </div>
            {field.evidence.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">See it in action</p>
                <ul className="mt-3 space-y-1.5">
                  {field.evidence.map((e) => {
                    const external = e.href.startsWith("http");
                    const cls =
                      "group inline-flex items-center gap-1.5 py-0.5 text-sm text-foreground transition-colors hover:text-accent";
                    return (
                      <li key={e.href}>
                        {external ? (
                          <a href={e.href} target="_blank" rel="noreferrer" className={cls}>
                            {e.label}
                            <ArrowUpRight className="size-3.5 text-accent transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                          </a>
                        ) : (
                          <Link href={e.href} className={cls}>
                            {e.label}
                            <ArrowUpRight className="size-3.5 text-accent transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* Categories */}
          <div className="mt-8 grid gap-4 sm:mt-10 md:grid-cols-2">
            {field.categories.map((cat, ci) => (
              <motion.section
                key={cat.title}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: reduce ? 0 : 0.06 * ci, ease }}
                className={cn(
                  "touch-focus group relative min-w-0 overflow-hidden rounded-2xl border border-border bg-card p-6 transition-colors duration-300 hover:border-accent/60 sm:p-7",
                  // A lone last card spans the full row.
                  field.categories.length % 2 === 1 && ci === field.categories.length - 1 && "md:col-span-2"
                )}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-lg font-semibold sm:text-xl">{cat.title}</h3>
                  <span className="nums font-display text-sm text-muted-foreground">
                    {String(cat.skills.length).padStart(2, "0")}
                  </span>
                </div>
                <span aria-hidden className="rule-accent mt-3 block w-10" />
                <ul className="mt-5 flex flex-wrap gap-2">
                  {cat.skills.map((s, si) => (
                    <motion.li
                      key={s}
                      initial={reduce ? false : { opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.25, delay: reduce ? 0 : 0.06 * ci + 0.015 * si }}
                      className="rounded-full border border-border bg-background px-3 py-1.5 text-sm text-foreground transition-colors duration-200 hover:border-accent hover:text-accent"
                    >
                      {s}
                    </motion.li>
                  ))}
                </ul>
              </motion.section>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
