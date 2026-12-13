"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, FolderKanban, FolderTree, Plus, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { spaceStyle, type Space } from "@/lib/spaces";
import { SpaceGlyph } from "@/components/office/space-glyph";
import { SpaceForm } from "@/components/office/space-form";

export default function SpacesPage() {
  const [spaces, setSpaces] = React.useState<Space[] | null>(null);
  const [error, setError] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [seeding, setSeeding] = React.useState(false);

  React.useEffect(() => {
    api<{ spaces: Space[] }>("/spaces")
      .then((r) => setSpaces(r.spaces))
      .catch((e: Error) => setError(e.message));
  }, []);

  const addStarter = async () => {
    setSeeding(true);
    try {
      setSpaces((await api<{ spaces: Space[] }>("/spaces/starter", { method: "POST" })).spaces);
    } catch (e) {
      setError((e as Error).message);
    }
    setSeeding(false);
  };

  if (error) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{error}</p>;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Knowledge</p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Your spaces</h2>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
            One home for each area of your work and ambition. Open a space to organise it into folders.
          </p>
        </div>
        {spaces && spaces.length > 0 && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="size-4" /> New space
          </button>
        )}
      </div>

      {spaces === null ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-muted/60" />
          ))}
        </div>
      ) : spaces.length === 0 ? (
        <div className="bg-spotlight mt-8 rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-xl border border-border bg-background text-accent">
            <FolderKanban className="size-6" />
          </span>
          <p className="mt-5 text-lg font-semibold">Set up your spaces</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Start with your six areas (Franklyn Group, Governor of Bayelsa State, Military Technology & Cybersecurity, AI Engineering,
            Business Development and IT Solutions), each with a few folders. You can rename or remove any of them.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={addStarter}
              disabled={seeding}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <Sparkles className="size-4" /> {seeding ? "Setting up…" : "Add my six spaces"}
            </button>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
            >
              <Plus className="size-4" /> Start from scratch
            </button>
          </div>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {spaces.map((s, i) => {
            return (
              <motion.li
                key={s.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                style={spaceStyle(s.color)}
                className="min-w-0"
              >
                <Link
                  href={`/office/spaces/${s.id}`}
                  className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[color-mix(in_oklab,var(--space)_55%,var(--border))] hover:shadow-lg"
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-[var(--space)] opacity-[0.08] blur-2xl transition-opacity duration-300 group-hover:opacity-20"
                  />
                  <span className="absolute inset-x-0 top-0 h-0.5 bg-[var(--space)] opacity-70" />
                  <span className="flex items-start justify-between gap-3">
                    <span className="flex size-12 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--space)_15%,transparent)] text-[var(--space)]">
                      <SpaceGlyph icon={s.icon} className="size-[1.35rem]" />
                    </span>
                    <ArrowUpRight className="size-4 text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--space)]" />
                  </span>
                  <span className="mt-5 text-lg font-semibold leading-snug">{s.name}</span>
                  {s.description && <span className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{s.description}</span>}
                  <span className="mt-auto flex items-center gap-1.5 pt-5 text-xs font-medium text-muted-foreground">
                    <FolderTree className="size-3.5" />
                    <span className="nums">{s.folderCount ?? 0}</span> {s.folderCount === 1 ? "folder" : "folders"}
                  </span>
                </Link>
              </motion.li>
            );
          })}
          <motion.li initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: spaces.length * 0.05 }}>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="flex h-full min-h-44 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-sm font-medium text-muted-foreground transition-colors hover:border-accent hover:text-accent"
            >
              <Plus className="size-5" /> New space
            </button>
          </motion.li>
        </ul>
      )}

      <SpaceForm open={creating} onClose={() => setCreating(false)} onSaved={(s) => setSpaces((ss) => [...(ss ?? []), { ...s, folderCount: 0 }])} />
    </div>
  );
}
