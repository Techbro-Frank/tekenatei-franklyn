"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookMarked, Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { kinds, tracksProgress, type Resource, type ResourceKind, type ResourceStatus } from "@/lib/library";
import type { Space } from "@/lib/spaces";
import { cn } from "@/lib/utils";
import { ResourceCard } from "@/components/office/resource-card";
import { ResourceForm } from "@/components/office/resource-form";
import { useOpenParam } from "@/lib/use-open-param";

export default function LibraryPage() {
  const [items, setItems] = React.useState<Resource[] | null>(null);
  const [spaces, setSpaces] = React.useState<Space[]>([]);
  const [error, setError] = React.useState("");
  const [kind, setKind] = React.useState<ResourceKind | "all">("all");
  const [status, setStatus] = React.useState<ResourceStatus | "all">("all");
  const [spaceId, setSpaceId] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [editing, setEditing] = React.useState<Resource | "new" | null>(null);

  useOpenParam(items, (id) => {
    const found = items?.find((x) => x.id === id);
    if (found) setEditing(found);
    return !!found;
  });

  React.useEffect(() => {
    api<{ resources: Resource[] }>("/resources")
      .then((r) => setItems(r.resources))
      .catch((e: Error) => setError(e.message));
    api<{ spaces: Space[] }>("/spaces").then((r) => setSpaces(r.spaces), () => {});
  }, []);

  const put = (r: Resource) => setItems((xs) => (xs?.some((x) => x.id === r.id) ? xs.map((x) => (x.id === r.id ? r : x)) : [r, ...(xs ?? [])]));

  /** Quick progress bump from the "Continue learning" strip. */
  const bump = async (r: Resource) => {
    const progress = Math.min(100, r.progress + 10);
    const json = progress === 100 ? { status: "done" } : { progress };
    put({ ...r, progress, status: progress === 100 ? "done" : r.status });
    try {
      put((await api<{ resource: Resource }>(`/resources/${r.id}`, { method: "PATCH", json })).resource);
    } catch {
      put(r);
    }
  };

  if (error) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{error}</p>;

  const all = items ?? [];
  const spaceName = new Map(spaces.map((s) => [s.id, s.name]));
  const q = query.trim().toLowerCase();
  const shown = all.filter(
    (r) =>
      (kind === "all" || r.kind === kind) &&
      (status === "all" || r.status === status) &&
      (!spaceId || r.spaceId === spaceId) &&
      (!q || [r.title, r.description, r.author, r.siteName, r.notes].some((t) => t?.toLowerCase().includes(q)))
  );
  const learning = all.filter((r) => tracksProgress(r.kind) && r.status === "active");
  const year = new Date().getFullYear();
  const finishedThisYear = all.filter((r) => r.finishedAt && new Date(r.finishedAt).getFullYear() === year).length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Knowledge</p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Library</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Articles, videos, courses, books and documents, all in one place.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Plus className="size-4" /> Add
        </button>
      </div>

      {all.length > 0 && (
        <div className="mt-6 grid grid-cols-3 gap-3">
          {[
            { label: "Saved", value: all.length },
            { label: "In progress", value: all.filter((r) => r.status === "active").length },
            { label: `Finished in ${year}`, value: finishedThisYear },
          ].map((s) => (
            <div key={s.label} className="min-w-0 rounded-xl border border-border bg-card px-4 py-3">
              <p className="truncate text-xs text-muted-foreground">{s.label}</p>
              <p className="nums mt-1 text-lg font-semibold">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {learning.length > 0 && (
        <section className="mt-6 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Continue learning</h3>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {learning.map((r) => {
              const { Icon } = kinds[r.kind];
              return (
                <li key={r.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-background p-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] text-accent">
                    <Icon className="size-[1.1rem]" />
                  </span>
                  <button type="button" onClick={() => setEditing(r)} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-medium">{r.title}</span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <span className="block h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${r.progress}%` }} />
                      </span>
                      <span className="nums text-xs text-muted-foreground">{r.progress}%</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => bump(r)}
                    title="Add 10%"
                    className="nums shrink-0 rounded-md border border-border px-2 py-1 text-xs font-medium text-muted-foreground hover:border-accent hover:text-accent"
                  >
                    +10%
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {all.length > 0 && (
        <div className="mt-6 space-y-3">
          <div className="-mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {(["all", ...Object.keys(kinds)] as const).map((k) => {
              const n = k === "all" ? all.length : all.filter((r) => r.kind === k).length;
              if (k !== "all" && !n) return null;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k as ResourceKind | "all")}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                    kind === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {k === "all" ? "All" : kinds[k as ResourceKind].plural} <span className="nums opacity-70">{n}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="relative min-w-[12rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your library"
                className="w-full rounded-lg border border-border bg-card py-2 pl-9 pr-3 text-sm outline-none focus:border-accent"
              />
            </label>
            <select value={status} onChange={(e) => setStatus(e.target.value as ResourceStatus | "all")} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
              <option value="all">Any status</option>
              <option value="want">Not started</option>
              <option value="active">In progress</option>
              <option value="done">Finished</option>
            </select>
            {spaces.length > 0 && (
              <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)} className="max-w-[14rem] rounded-lg border border-border bg-card px-3 py-2 text-sm">
                <option value="">All spaces</option>
                {spaces.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {items === null ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted/60" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <div className="bg-spotlight mt-6 rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-xl border border-border bg-background text-accent">
            <BookMarked className="size-6" />
          </span>
          <p className="mt-5 text-lg font-semibold">{all.length ? "Nothing matches" : "Start your library"}</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            {all.length
              ? "Try another filter or search."
              : "Paste a link to an article, YouTube video, course or book and it fills in the details. Or upload a PDF."}
          </p>
        </div>
      ) : (
        <motion.ul layout className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {shown.map((r) => (
              <ResourceCard key={r.id} r={r} onOpen={() => setEditing(r)} spaceName={r.spaceId ? spaceName.get(r.spaceId) : undefined} />
            ))}
          </AnimatePresence>
        </motion.ul>
      )}

      <ResourceForm
        open={!!editing}
        onClose={() => setEditing(null)}
        resource={editing && editing !== "new" ? editing : undefined}
        defaults={{ kind: kind === "all" ? undefined : kind, spaceId: spaceId || undefined }}
        onSaved={put}
        onDeleted={(id) => setItems((xs) => xs?.filter((x) => x.id !== id) ?? xs)}
      />
    </div>
  );
}
