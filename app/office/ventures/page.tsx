"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { spaceColors, spaceIcons, type Space } from "@/lib/spaces";
import { kindLabel, stageIndex, stages, type Kind, type Stage, type Venture } from "@/lib/ventures";
import { SpaceGlyph } from "@/components/office/space-glyph";
import { Modal, FormActions, fieldClass } from "@/components/office/modal";

const tint = (color: string, pct: number) => `color-mix(in oklab, ${spaceColors[color] ?? spaceColors.blue} ${pct}%, transparent)`;
const hex = (color: string) => spaceColors[color] ?? spaceColors.blue!;
const lgCols = ["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4"];

export default function VenturesPage() {
  const [ventures, setVentures] = React.useState<Venture[] | null>(null);
  const [spaces, setSpaces] = React.useState<Space[]>([]);
  const [error, setError] = React.useState("");
  const [editing, setEditing] = React.useState<Venture | { parentId: string | null } | null>(null);

  React.useEffect(() => {
    api<{ ventures: Venture[] }>("/ventures").then((r) => setVentures(r.ventures), (e: Error) => setError(e.message));
    api<{ spaces: Space[] }>("/spaces").then((r) => setSpaces(r.spaces), () => {});
  }, []);

  if (!ventures) return error ? <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{error}</p> : <Loader2 className="mx-auto mt-10 size-5 animate-spin text-muted-foreground" />;

  const ids = new Set(ventures.map((v) => v.id));
  const roots = ventures.filter((v) => !v.parentId || !ids.has(v.parentId));
  const childrenOf = (id: string) => ventures.filter((v) => v.parentId === id);
  const save = (v: Venture) => setVentures((vs) => (vs!.some((x) => x.id === v.id) ? vs!.map((x) => (x.id === v.id ? v : x)) : [...vs!, v]));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Ventures</p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">What I&rsquo;m building</h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">The group, the companies under it, what each one does and how far along it is.</p>
        </div>
        <button type="button" onClick={() => setEditing({ parentId: null })} className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium hover:border-[color-mix(in_oklab,var(--accent)_40%,var(--border))]">
          <Plus className="size-4" /> New venture
        </button>
      </div>

      <div className="mt-8 space-y-16">
        {roots.map((root) => (
          <Tree key={root.id} root={root} kids={childrenOf(root.id)} grandkids={childrenOf} spaces={spaces} onEdit={setEditing} onAdd={(parentId) => setEditing({ parentId })} />
        ))}
        {!roots.length && (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Nothing here yet. Start with your group, then add the companies under it.
          </div>
        )}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing && "id" in editing ? `Edit ${editing.name}` : "New venture"} wide>
        {editing && (
          <VentureForm
            key={"id" in editing ? editing.id : `new-${editing.parentId}`}
            initial={editing}
            ventures={ventures}
            spaces={spaces}
            onClose={() => setEditing(null)}
            onSaved={(v) => {
              save(v);
              setEditing(null);
            }}
            onDeleted={(id) => {
              setVentures((vs) => vs!.filter((x) => x.id !== id).map((x) => (x.parentId === id ? { ...x, parentId: null } : x)));
              setEditing(null);
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function Tree({
  root,
  kids,
  grandkids,
  spaces,
  onEdit,
  onAdd,
}: {
  root: Venture;
  kids: Venture[];
  grandkids: (id: string) => Venture[];
  spaces: Space[];
  onEdit: (v: Venture) => void;
  onAdd: (parentId: string) => void;
}) {
  const reduce = useReducedMotion();
  const cols = Math.min(Math.max(kids.length, 1), 4);
  const inset = `${50 / cols}%`;
  const space = spaces.find((s) => s.id === root.spaceId);
  const counts = stages.map((s) => ({ ...s, n: kids.filter((k) => k.status === s.id).length })).filter((s) => s.n);

  return (
    <section>
      {/* The group */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl border bg-card p-6 text-center sm:p-8"
        style={{ borderColor: tint(root.color, 45), boxShadow: `0 24px 60px -30px ${tint(root.color, 55)}` }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(120% 80% at 50% -10%, ${tint(root.color, 22)}, transparent 60%)` }} />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(90deg, transparent, ${hex(root.color)}, transparent)` }} />
        <button type="button" onClick={() => onEdit(root)} aria-label={`Edit ${root.name}`} className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
          <Pencil className="size-4" />
        </button>
        <div className="relative">
          <span className="mx-auto flex size-16 items-center justify-center rounded-2xl border" style={{ borderColor: tint(root.color, 50), background: tint(root.color, 14), color: hex(root.color) }}>
            <SpaceGlyph icon={root.icon} className="size-8" />
          </span>
          <p className="mt-4 text-[0.7rem] font-semibold uppercase tracking-[0.22em]" style={{ color: hex(root.color) }}>
            {kindLabel[root.kind]}
          </p>
          <h3 className="mt-1 flex flex-wrap items-center justify-center gap-2 font-display text-3xl font-semibold sm:text-4xl">
            {root.name}
            {root.nameTbd && <TbdPill />}
          </h3>
          {root.tagline && <p className="mx-auto mt-2 max-w-xl text-muted-foreground">{root.tagline}</p>}
          {root.description && <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground/90">{root.description}</p>}
          {!!root.services.length && (
            <ul className="mt-5 flex flex-wrap justify-center gap-2">
              {root.services.map((s) => (
                <li key={s} className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium">
                  {s}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <StagePill stage={root.status} />
            <span>
              <strong className="nums text-foreground">{kids.length}</strong> {kids.length === 1 ? "venture" : "ventures"} under it
            </span>
            {counts.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1">
                <s.Icon className="size-3.5" /> {s.n} {s.label.toLowerCase()}
              </span>
            ))}
            {space && (
              <Link href={`/office/spaces/${space.id}`} className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
                {space.name} space <ArrowUpRight className="size-3" />
              </Link>
            )}
          </div>
        </div>
      </motion.div>

      {/* Trunk */}
      <motion.div aria-hidden initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.25, duration: 0.3 }} className="mx-auto h-10 w-px origin-top" style={{ background: tint(root.color, 60) }} />

      {/* Companies */}
      <div className={cn("relative grid gap-5 pl-6 lg:gap-6 lg:pl-0", lgCols[cols])}>
        {/* rail: vertical on small screens, horizontal across the tops on large ones */}
        <span aria-hidden className="absolute bottom-6 left-2 top-0 w-px lg:hidden" style={{ background: tint(root.color, 45) }} />
        {kids.length > 1 && (
          <motion.span
            aria-hidden
            initial={reduce ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.45, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-0 hidden h-px lg:block"
            style={{ left: inset, right: inset, background: tint(root.color, 60) }}
          />
        )}
        {kids.map((k, i) => (
          <motion.div
            key={k.id}
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 + i * 0.08, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex flex-col"
          >
            <span aria-hidden className="absolute -left-4 top-9 h-px w-4 lg:hidden" style={{ background: tint(root.color, 45) }} />
            <span aria-hidden className="mx-auto hidden h-6 w-px lg:block" style={{ background: tint(root.color, 60) }} />
            <CompanyCard v={k} under={grandkids(k.id)} spaces={spaces} onEdit={onEdit} />
          </motion.div>
        ))}
      </div>
      <div className="mt-6 flex justify-center">
        <button type="button" onClick={() => onAdd(root.id)} className="flex items-center gap-1.5 rounded-full border border-dashed border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:border-accent hover:text-foreground">
          <Plus className="size-4" /> Add a company under {root.name}
        </button>
      </div>
    </section>
  );
}

function TbdPill() {
  return <span className="rounded-full border border-dashed border-muted-foreground/50 px-2 py-0.5 align-middle font-sans text-[0.65rem] font-semibold uppercase tracking-wider text-muted-foreground">Name TBD</span>;
}

function StagePill({ stage }: { stage: Stage }) {
  const s = stages[stageIndex(stage)]!;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
      <s.Icon className="size-3.5" /> {s.label}
    </span>
  );
}

function CompanyCard({ v, under, spaces, onEdit }: { v: Venture; under: Venture[]; spaces: Space[]; onEdit: (v: Venture) => void }) {
  const at = stageIndex(v.status);
  const space = spaces.find((s) => s.id === v.spaceId);
  return (
    <article
      className="group relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1"
      style={{ ["--vc" as string]: hex(v.color) }}
    >
      <span aria-hidden className="h-1 w-full" style={{ background: hex(v.color) }} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl" style={{ background: tint(v.color, 16), color: hex(v.color) }}>
            <SpaceGlyph icon={v.icon} className="size-5" />
          </span>
          <p className="min-w-0 flex-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em]" style={{ color: hex(v.color) }}>
            {kindLabel[v.kind]}
          </p>
          <button type="button" onClick={() => onEdit(v)} aria-label={`Edit ${v.name}`} className="-mr-1 flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground opacity-60 hover:bg-muted hover:text-foreground group-hover:opacity-100">
            <Pencil className="size-3.5" />
          </button>
        </div>
        <h4 className="mt-3 font-display text-xl font-semibold leading-snug">{v.name}</h4>
        {v.nameTbd && (
          <span className="mt-1.5 inline-block">
            <TbdPill />
          </span>
        )}
        {v.tagline && <p className="mt-3 text-sm text-muted-foreground">{v.tagline}</p>}

        {/* Stage track */}
        <div className="mt-4" aria-label={`Stage: ${stages[at]!.label}`}>
          <div className="flex gap-1">
            {stages.map((s, i) => (
              <span key={s.id} className="h-1.5 flex-1 rounded-full" style={{ background: i <= at ? hex(v.color) : "var(--muted)" }} />
            ))}
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-muted-foreground">
            {React.createElement(stages[at]!.Icon, { className: "size-3.5" })} {stages[at]!.label}
          </p>
        </div>

        {!!v.services.length && (
          <ul className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
            {v.services.map((s) => (
              <li key={s} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0" style={{ color: hex(v.color) }} />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        )}
        {!!under.length && (
          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border pt-4">
            {under.map((u) => (
              <button key={u.id} type="button" onClick={() => onEdit(u)} className="rounded-full border border-border px-2.5 py-1 text-xs font-medium hover:border-accent">
                {u.name}
              </button>
            ))}
          </div>
        )}
        {space && (
          <Link href={`/office/spaces/${space.id}`} className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-medium text-accent hover:underline">
            {space.name} space <ArrowUpRight className="size-3" />
          </Link>
        )}
      </div>
    </article>
  );
}

function VentureForm({
  initial,
  ventures,
  spaces,
  onClose,
  onSaved,
  onDeleted,
}: {
  initial: Venture | { parentId: string | null };
  ventures: Venture[];
  spaces: Space[];
  onClose: () => void;
  onSaved: (v: Venture) => void;
  onDeleted: (id: string) => void;
}) {
  const existing = "id" in initial ? initial : null;
  const [f, setF] = React.useState({
    name: existing?.name ?? "",
    nameTbd: existing?.nameTbd ?? false,
    kind: (existing?.kind ?? (initial.parentId ? "company" : "group")) as Kind,
    parentId: initial.parentId ?? "",
    status: (existing?.status ?? "idea") as Stage,
    tagline: existing?.tagline ?? "",
    description: existing?.description ?? "",
    color: existing?.color ?? "blue",
    icon: existing?.icon ?? "building",
    spaceId: existing?.spaceId ?? "",
    services: existing?.services.length ? existing.services : [""],
  });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const label = "text-xs font-medium text-muted-foreground";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const json = { ...f, parentId: f.parentId || null, spaceId: f.spaceId || null, services: f.services.map((s) => s.trim()).filter(Boolean) };
    try {
      const { venture } = existing
        ? await api<{ venture: Venture }>(`/ventures/${existing.id}`, { method: "PATCH", json })
        : await api<{ venture: Venture }>("/ventures", { method: "POST", json });
      onSaved(venture);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!existing || !window.confirm(`Delete ${existing.name}? Anything under it moves up a level.`)) return;
    try {
      await api(`/ventures/${existing.id}`, { method: "DELETE" });
      onDeleted(existing.id);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block">
          <span className={label}>Name</span>
          <input value={f.name} onChange={(e) => set("name", e.target.value)} required maxLength={120} placeholder="e.g. Tekena Advisory Limited" className={cn(fieldClass, "mt-1.5 text-base font-medium")} />
        </label>
        <label className="flex items-center gap-2 pb-2.5 text-sm">
          <input type="checkbox" checked={f.nameTbd} onChange={(e) => set("nameTbd", e.target.checked)} className="size-4 accent-[var(--accent)]" />
          Name not final yet
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className={label}>Type</span>
          <select value={f.kind} onChange={(e) => set("kind", e.target.value as Kind)} className={cn(fieldClass, "mt-1.5")}>
            {Object.entries(kindLabel).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={label}>Sits under</span>
          <select value={f.parentId} onChange={(e) => set("parentId", e.target.value)} className={cn(fieldClass, "mt-1.5")}>
            <option value="">Nothing (top level)</option>
            {ventures
              .filter((v) => v.id !== existing?.id)
              .map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
          </select>
        </label>
        <label className="block">
          <span className={label}>Linked space</span>
          <select value={f.spaceId} onChange={(e) => set("spaceId", e.target.value)} className={cn(fieldClass, "mt-1.5")}>
            <option value="">None</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div>
        <span className={label}>Stage</span>
        <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stages.map((s) => (
            <button key={s.id} type="button" onClick={() => set("status", s.id)} aria-pressed={f.status === s.id} className={cn("flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium", f.status === s.id ? "border-accent bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] text-foreground" : "border-border text-muted-foreground hover:text-foreground")}>
              <s.Icon className="size-4" /> {s.label}
            </button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className={label}>One line about it</span>
        <input value={f.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={200} placeholder="e.g. IT consulting: software built for clients." className={cn(fieldClass, "mt-1.5")} />
      </label>
      <label className="block">
        <span className={label}>More detail</span>
        <textarea value={f.description} onChange={(e) => set("description", e.target.value)} rows={3} maxLength={5000} className={cn(fieldClass, "mt-1.5 resize-y")} />
      </label>
      <div>
        <span className={label}>What it does (services or products)</span>
        <ul className="mt-1.5 space-y-2">
          {f.services.map((s, i) => (
            <li key={i} className="flex gap-2">
              <input
                value={s}
                onChange={(e) => set("services", f.services.map((x, j) => (j === i ? e.target.value : x)))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    set("services", [...f.services.slice(0, i + 1), "", ...f.services.slice(i + 1)]);
                  }
                }}
                maxLength={120}
                placeholder="e.g. Websites"
                aria-label={`Service ${i + 1}`}
                className={fieldClass}
              />
              <button type="button" onClick={() => set("services", f.services.length > 1 ? f.services.filter((_, j) => j !== i) : [""])} aria-label="Remove" className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => set("services", [...f.services, ""])} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
          <Plus className="size-4" /> Add another
        </button>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <span className={label}>Colour</span>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {Object.entries(spaceColors).map(([k, c]) => (
              <button key={k} type="button" onClick={() => set("color", k)} aria-label={k} aria-pressed={f.color === k} className={cn("size-8 rounded-full ring-offset-2 ring-offset-card", f.color === k && "ring-2 ring-foreground")} style={{ background: c }} />
            ))}
          </div>
        </div>
        <div>
          <span className={label}>Icon</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {Object.keys(spaceIcons).map((k) => (
              <button key={k} type="button" onClick={() => set("icon", k)} aria-label={k} aria-pressed={f.icon === k} className={cn("flex size-9 items-center justify-center rounded-lg border", f.icon === k ? "border-accent text-accent" : "border-border text-muted-foreground hover:text-foreground")}>
                <SpaceGlyph icon={k} className="size-4" />
              </button>
            ))}
          </div>
        </div>
      </div>
      {existing && (
        <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 text-sm text-destructive hover:underline">
          <Trash2 className="size-4" /> Delete
        </button>
      )}
      <FormActions busy={busy} label={existing ? "Save" : "Create"} onCancel={onClose} error={error} />
    </form>
  );
}
