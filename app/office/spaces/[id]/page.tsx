"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BookPlus,
  ChevronRight,
  Folder as FolderIcon,
  FolderInput,
  FolderOpen,
  FolderPlus,
  ListChecks,
  NotebookPen,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import { childrenOf, descendantIds, pathTo, spaceStyle, type Folder, type Space } from "@/lib/spaces";
import { cn } from "@/lib/utils";
import { SpaceGlyph } from "@/components/office/space-glyph";
import { FormActions, Modal, fieldClass } from "@/components/office/modal";
import { SpaceForm } from "@/components/office/space-form";
import { ResourceCard } from "@/components/office/resource-card";
import { ResourceForm } from "@/components/office/resource-form";
import type { Resource } from "@/lib/library";
import { noteTitle, whenEdited, type NoteSummary } from "@/lib/notes";

type Dialog = { kind: "new"; parentId: string | null } | { kind: "rename"; folder: Folder } | { kind: "move"; folder: Folder } | null;

const btn = "inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

function SpaceView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const selectedId = useSearchParams().get("f");
  const [space, setSpace] = React.useState<Space | null>(null);
  const [folders, setFolders] = React.useState<Folder[]>([]);
  const [error, setError] = React.useState("");
  const [editing, setEditing] = React.useState(false);
  const [dialog, setDialog] = React.useState<Dialog>(null);
  const [expanded, setExpanded] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    api<{ space: Space; folders: Folder[] }>(`/spaces/${id}`)
      .then((r) => {
        setSpace(r.space);
        setFolders(r.folders);
      })
      .catch((e: Error) => setError(e.message));
  }, [id]);

  const selected = folders.find((f) => f.id === selectedId) ?? null;
  const path = pathTo(folders, selected?.id ?? null);
  // Folders on the way to the selected one are always open.
  const open = new Set([...expanded, ...path.map((f) => f.id)]);

  const select = (folderId: string | null) =>
    router.replace(folderId ? `/office/spaces/${id}?f=${folderId}` : `/office/spaces/${id}`, { scroll: false });

  const toggle = (folderId: string) =>
    setExpanded((s) => {
      const next = new Set(s);
      if (open.has(folderId)) {
        next.delete(folderId);
        // Closing an ancestor of the selection: move the selection up to it.
        if (path.some((f) => f.id === folderId) && selectedId !== folderId) select(folderId);
      } else next.add(folderId);
      return next;
    });

  const removeFolder = async (f: Folder) => {
    const inside = descendantIds(folders, f.id).size - 1;
    const extra = inside ? ` and the ${inside} folder${inside === 1 ? "" : "s"} inside it` : "";
    if (!window.confirm(`Delete "${f.name}"${extra}? This can't be undone.`)) return;
    await api(`/folders/${f.id}`, { method: "DELETE" });
    const gone = descendantIds(folders, f.id);
    setFolders((fs) => fs.filter((x) => !gone.has(x.id)));
    select(f.parentId);
  };

  const removeSpace = async () => {
    if (!space) return;
    if (!window.confirm(`Delete the space "${space.name}" and all ${folders.length} folders in it? This can't be undone.`)) return;
    await api(`/spaces/${space.id}`, { method: "DELETE" });
    router.push("/office/spaces");
  };

  if (error)
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        {error}{" "}
        <Link href="/office/spaces" className="font-medium text-accent hover:underline">
          Back to spaces
        </Link>
      </div>
    );
  if (!space) return <div className="h-64 animate-pulse rounded-2xl bg-muted/60" />;

  const here = childrenOf(folders, selected?.id ?? null);

  return (
    <div style={spaceStyle(space.color)}>
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-7"
      >
        <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-[var(--space)] opacity-10 blur-3xl" />
        <span className="absolute inset-x-0 top-0 h-1 bg-[var(--space)]" />
        <Link href="/office/spaces" className="relative inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> All spaces
        </Link>
        <div className="relative mt-4 flex flex-wrap items-start gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--space)_16%,transparent)] text-[var(--space)]">
            <SpaceGlyph icon={space.icon} className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-semibold leading-tight sm:text-3xl">{space.name}</h2>
            {space.description && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">{space.description}</p>}
          </div>
          <div className="flex gap-1">
            <button type="button" onClick={() => setEditing(true)} className={btn}>
              <Pencil className="size-4" /> <span className="hidden sm:inline">Edit</span>
            </button>
            <button
              type="button"
              onClick={removeSpace}
              title="Delete space"
              className={cn(btn, "hover:bg-[color-mix(in_oklab,var(--destructive)_12%,transparent)] hover:text-destructive")}
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      </motion.header>

      <div className="mt-5 grid gap-5 lg:grid-cols-[17rem_1fr]">
        {/* Folder tree */}
        <aside className="min-w-0 rounded-2xl border border-border bg-card p-3 lg:self-start">
          <div className="flex items-center justify-between px-2 pb-2">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Folders</span>
            <button
              type="button"
              onClick={() => setDialog({ kind: "new", parentId: null })}
              title="New folder"
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <FolderPlus className="size-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => select(null)}
            className={cn(
              "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-muted",
              !selected && "bg-[color-mix(in_oklab,var(--space)_12%,transparent)] font-medium"
            )}
          >
            <SpaceGlyph icon={space.icon} className="size-4 shrink-0 text-[var(--space)]" />
            <span className="truncate">Overview</span>
          </button>
          {folders.length === 0 ? (
            <p className="px-2 py-4 text-sm text-muted-foreground">No folders yet.</p>
          ) : (
            <ul className="mt-1">
              {childrenOf(folders, null).map((f) => (
                <TreeNode key={f.id} folder={f} folders={folders} depth={0} open={open} selectedId={selectedId} onSelect={select} onToggle={toggle} />
              ))}
            </ul>
          )}
        </aside>

        {/* Current folder */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={selected?.id ?? "root"}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="min-w-0 rounded-2xl border border-border bg-card"
          >
            <div className="border-b border-border p-4 sm:p-5">
              <nav aria-label="Folder path" className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
                <button type="button" onClick={() => select(null)} className="hover:text-foreground">
                  {space.name}
                </button>
                {path.map((f) => (
                  <React.Fragment key={f.id}>
                    <ChevronRight className="size-3.5 shrink-0" />
                    <button type="button" onClick={() => select(f.id)} className={cn("max-w-[12rem] truncate hover:text-foreground", f.id === selectedId && "text-foreground")}>
                      {f.name}
                    </button>
                  </React.Fragment>
                ))}
              </nav>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                <h3 className="mr-auto min-w-0 truncate text-xl font-semibold">{selected ? selected.name : "Overview"}</h3>
                <div className="flex flex-wrap gap-1">
                  <button type="button" onClick={() => setDialog({ kind: "new", parentId: selected?.id ?? null })} className={btn}>
                    <FolderPlus className="size-4" /> New folder
                  </button>
                  {selected && (
                    <>
                      <button type="button" onClick={() => setDialog({ kind: "rename", folder: selected })} className={btn} title="Rename">
                        <Pencil className="size-4" /> <span className="hidden sm:inline">Rename</span>
                      </button>
                      <button type="button" onClick={() => setDialog({ kind: "move", folder: selected })} className={btn} title="Move">
                        <FolderInput className="size-4" /> <span className="hidden sm:inline">Move</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFolder(selected)}
                        title="Delete folder"
                        className={cn(btn, "hover:bg-[color-mix(in_oklab,var(--destructive)_12%,transparent)] hover:text-destructive")}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <h4 className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {selected ? "Folders inside" : "Folders"}
              </h4>
              {here.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setDialog({ kind: "new", parentId: selected?.id ?? null })}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground transition-colors hover:border-[var(--space)] hover:text-[var(--space)]"
                >
                  <FolderPlus className="size-4" /> Add a folder {selected ? "inside this one" : "to this space"}
                </button>
              ) : (
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {here.map((f, i) => {
                    const inside = childrenOf(folders, f.id).length;
                    return (
                      <motion.li key={f.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                        <button
                          type="button"
                          onClick={() => select(f.id)}
                          className="group flex w-full items-center gap-3 rounded-xl border border-border bg-background p-3.5 text-left transition-all hover:-translate-y-px hover:border-[color-mix(in_oklab,var(--space)_50%,var(--border))]"
                        >
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_oklab,var(--space)_13%,transparent)] text-[var(--space)]">
                            <FolderIcon className="size-[1.1rem] group-hover:hidden" />
                            <FolderOpen className="hidden size-[1.1rem] group-hover:block" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{f.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {inside ? `${inside} folder${inside === 1 ? "" : "s"}` : "Empty"}
                            </span>
                          </span>
                        </button>
                      </motion.li>
                    );
                  })}
                </ul>
              )}

              <FiledResources spaceId={space.id} folderId={selected?.id ?? null} folders={folders} />

              <FiledNotes spaceId={space.id} folderId={selected?.id ?? null} folders={folders} />

              <div className="mt-8 rounded-xl border border-dashed border-border p-4">
                <ListChecks className="size-4 text-muted-foreground" />
                <p className="mt-3 text-sm font-medium">Tasks</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Work to do for this area · coming soon</p>
              </div>
            </div>
          </motion.section>
        </AnimatePresence>
      </div>

      <SpaceForm open={editing} onClose={() => setEditing(false)} space={space} onSaved={setSpace} />
      <FolderDialog
        dialog={dialog}
        spaceId={space.id}
        folders={folders}
        onClose={() => setDialog(null)}
        onSaved={(f, isNew) => {
          setFolders((fs) => (isNew ? [...fs, f] : fs.map((x) => (x.id === f.id ? f : x))));
          if (f.parentId) setExpanded((s) => new Set(s).add(f.parentId!));
          if (isNew || dialog?.kind === "move") select(isNew ? (f.parentId ?? null) : f.id);
        }}
      />
    </div>
  );
}

function TreeNode({
  folder,
  folders,
  depth,
  open,
  selectedId,
  onSelect,
  onToggle,
}: {
  folder: Folder;
  folders: Folder[];
  depth: number;
  open: Set<string>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
}) {
  const kids = childrenOf(folders, folder.id);
  const isOpen = open.has(folder.id);
  const active = folder.id === selectedId;
  return (
    <li>
      <div
        className={cn(
          "group flex items-center rounded-lg transition-colors hover:bg-muted",
          active && "bg-[color-mix(in_oklab,var(--space)_12%,transparent)]"
        )}
        style={{ paddingLeft: `${depth * 0.85}rem` }}
      >
        <button
          type="button"
          onClick={() => onToggle(folder.id)}
          aria-label={isOpen ? "Collapse" : "Expand"}
          aria-expanded={isOpen}
          className={cn("rounded p-1 text-muted-foreground hover:text-foreground", !kids.length && "invisible")}
        >
          <ChevronRight className={cn("size-3.5 transition-transform duration-200", isOpen && "rotate-90")} />
        </button>
        <button
          type="button"
          onClick={() => onSelect(folder.id)}
          className={cn("flex min-w-0 flex-1 items-center gap-2 py-1.5 pr-2 text-left text-sm", active && "font-medium")}
        >
          {isOpen && kids.length ? (
            <FolderOpen className="size-4 shrink-0 text-[var(--space)]" />
          ) : (
            <FolderIcon className="size-4 shrink-0 text-[var(--space)]" />
          )}
          <span className="truncate">{folder.name}</span>
        </button>
      </div>
      <AnimatePresence initial={false}>
        {isOpen && kids.length > 0 && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            {kids.map((k) => (
              <TreeNode key={k.id} folder={k} folders={folders} depth={depth + 1} open={open} selectedId={selectedId} onSelect={onSelect} onToggle={onToggle} />
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

function FolderDialog({
  dialog,
  spaceId,
  folders,
  onClose,
  onSaved,
}: {
  dialog: Dialog;
  spaceId: string;
  folders: Folder[];
  onClose: () => void;
  onSaved: (f: Folder, isNew: boolean) => void;
}) {
  const title = !dialog ? "" : dialog.kind === "new" ? "New folder" : dialog.kind === "rename" ? "Rename folder" : `Move "${dialog.folder.name}"`;
  return (
    <Modal open={!!dialog} onClose={onClose} title={title}>
      {dialog && <FolderFields key={JSON.stringify(dialog)} dialog={dialog} spaceId={spaceId} folders={folders} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}

function FolderFields({
  dialog,
  spaceId,
  folders,
  onClose,
  onSaved,
}: {
  dialog: NonNullable<Dialog>;
  spaceId: string;
  folders: Folder[];
  onClose: () => void;
  onSaved: (f: Folder, isNew: boolean) => void;
}) {
  const [name, setName] = React.useState(dialog.kind === "rename" ? dialog.folder.name : "");
  const [parentId, setParentId] = React.useState(dialog.kind === "move" ? (dialog.folder.parentId ?? "") : "");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  // Where a folder can move to: anywhere except itself and its own subfolders.
  const blocked = dialog.kind === "move" ? descendantIds(folders, dialog.folder.id) : new Set<string>();
  const options: { id: string; label: string }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const f of childrenOf(folders, parent)) {
      if (blocked.has(f.id)) continue;
      options.push({ id: f.id, label: `${"   ".repeat(depth)}${f.name}` });
      walk(f.id, depth + 1);
    }
  };
  walk(null, 0);

  const parentName = dialog.kind === "new" && dialog.parentId ? folders.find((f) => f.id === dialog.parentId)?.name : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (dialog.kind === "new") {
        const r = await api<{ folder: Folder }>(`/spaces/${spaceId}/folders`, { method: "POST", json: { name, parentId: dialog.parentId } });
        onSaved(r.folder, true);
      } else {
        const json = dialog.kind === "rename" ? { name } : { parentId: parentId || null };
        const r = await api<{ folder: Folder }>(`/folders/${dialog.folder.id}`, { method: "PATCH", json });
        onSaved(r.folder, false);
      }
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      {dialog.kind === "move" ? (
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Move into</span>
          <select value={parentId} onChange={(e) => setParentId(e.target.value)} className={fieldClass}>
            <option value="">Top level of the space</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">
            {parentName ? `Inside "${parentName}"` : dialog.kind === "new" ? "At the top level of the space" : "Name"}
          </span>
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder="Folder name" className={fieldClass} />
        </label>
      )}
      <FormActions busy={busy} label={dialog.kind === "new" ? "Create folder" : dialog.kind === "move" ? "Move" : "Save"} onCancel={onClose} error={error} />
    </form>
  );
}

/** Library items filed in this space, or in the selected folder and its subfolders. */
function FiledResources({ spaceId, folderId, folders }: { spaceId: string; folderId: string | null; folders: Folder[] }) {
  const [items, setItems] = React.useState<Resource[] | null>(null);
  const [editing, setEditing] = React.useState<Resource | "new" | null>(null);

  React.useEffect(() => {
    api<{ resources: Resource[] }>(`/resources?spaceId=${spaceId}`).then((r) => setItems(r.resources), () => setItems([]));
  }, [spaceId]);

  const inside = folderId ? descendantIds(folders, folderId) : null;
  const shown = (items ?? []).filter((r) => !inside || (r.folderId && inside.has(r.folderId)));
  const put = (r: Resource) =>
    setItems((xs) => {
      const rest = (xs ?? []).filter((x) => x.id !== r.id);
      return r.spaceId === spaceId ? [r, ...rest] : rest;
    });

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Library {items && <span className="nums">· {shown.length}</span>}
        </h4>
        <button type="button" onClick={() => setEditing("new")} className={btn}>
          <Plus className="size-4" /> Add resource
        </button>
      </div>
      {items === null ? (
        <div className="mt-3 h-24 animate-pulse rounded-xl bg-muted/60" />
      ) : shown.length === 0 ? (
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground transition-colors hover:border-[var(--space)] hover:text-[var(--space)]"
        >
          <BookPlus className="size-4" /> Save an article, video, course, book or PDF here
        </button>
      ) : (
        <ul className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((r) => (
            <ResourceCard key={r.id} r={r} onOpen={() => setEditing(r)} />
          ))}
        </ul>
      )}
      <ResourceForm
        open={!!editing}
        onClose={() => setEditing(null)}
        resource={editing && editing !== "new" ? editing : undefined}
        defaults={{ spaceId, folderId }}
        onSaved={put}
        onDeleted={(id) => setItems((xs) => xs?.filter((x) => x.id !== id) ?? xs)}
      />
    </div>
  );
}

/** Notes filed in this space, or in the selected folder and its subfolders. */
function FiledNotes({ spaceId, folderId, folders }: { spaceId: string; folderId: string | null; folders: Folder[] }) {
  const router = useRouter();
  const [items, setItems] = React.useState<NoteSummary[] | null>(null);

  React.useEffect(() => {
    api<{ notes: NoteSummary[] }>(`/notes?spaceId=${spaceId}`).then((r) => setItems(r.notes), () => setItems([]));
  }, [spaceId]);

  const inside = folderId ? descendantIds(folders, folderId) : null;
  const shown = (items ?? []).filter((n) => !inside || (n.folderId && inside.has(n.folderId)));

  const create = async () => {
    const { note } = await api<{ note: { id: string } }>("/notes", { method: "POST", json: { spaceId, folderId } });
    router.push(`/office/notes?n=${note.id}`);
  };

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Notes {items && <span className="nums">· {shown.length}</span>}
        </h4>
        <button type="button" onClick={create} className={btn}>
          <Plus className="size-4" /> New note
        </button>
      </div>
      {items === null ? (
        <div className="mt-3 h-16 animate-pulse rounded-xl bg-muted/60" />
      ) : shown.length === 0 ? (
        <button
          type="button"
          onClick={create}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground transition-colors hover:border-[var(--space)] hover:text-[var(--space)]"
        >
          <NotebookPen className="size-4" /> Write a note {folderId ? "in this folder" : "for this space"}
        </button>
      ) : (
        <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {shown.map((n) => (
            <li key={n.id}>
              <Link
                href={`/office/notes?n=${n.id}`}
                className="block rounded-xl border border-border bg-background p-3.5 transition-all hover:-translate-y-px hover:border-[color-mix(in_oklab,var(--space)_50%,var(--border))]"
              >
                <span className="flex items-center gap-1.5">
                  <NotebookPen className="size-3.5 shrink-0 text-[var(--space)]" />
                  <span className="truncate text-sm font-medium">{noteTitle(n)}</span>
                </span>
                <span className="mt-1 line-clamp-2 text-xs text-muted-foreground">{n.preview || "Empty"}</span>
                <span className="mt-1.5 block text-[0.7rem] text-muted-foreground">Edited {whenEdited(n.updatedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SpacePage() {
  return (
    <Suspense>
      <SpaceView />
    </Suspense>
  );
}
