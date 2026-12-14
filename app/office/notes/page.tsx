"use client";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Loader2, NotebookPen, Pin, PinOff, Plus, Search, StickyNote, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { noteTitle, whenEdited, type Note, type NoteSummary } from "@/lib/notes";
import { folderOptions, type Folder, type Space } from "@/lib/spaces";
import { cn } from "@/lib/utils";
import { NoteEditor } from "@/components/office/note-editor";

type SaveState = "saved" | "saving" | "error";

function NotesView() {
  const router = useRouter();
  const selected = useSearchParams().get("n");
  const [notes, setNotes] = React.useState<NoteSummary[] | null>(null);
  const [spaces, setSpaces] = React.useState<Space[]>([]);
  const [query, setQuery] = React.useState("");
  const [spaceFilter, setSpaceFilter] = React.useState("");
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    api<{ notes: NoteSummary[] }>("/notes")
      .then((r) => setNotes(r.notes))
      .catch((e: Error) => setError(e.message));
    api<{ spaces: Space[] }>("/spaces").then((r) => setSpaces(r.spaces), () => {});
  }, []);

  const open = React.useCallback((id: string | null) => router.replace(id ? `/office/notes?n=${id}` : "/office/notes", { scroll: false }), [router]);

  const create = async () => {
    const { note } = await api<{ note: Note }>("/notes", { method: "POST", json: { spaceId: spaceFilter || null } });
    setNotes((ns) => [{ ...note, preview: "" }, ...(ns ?? [])]);
    open(note.id);
  };

  /** Keeps the list in step with the open note (title, preview, pin, space). */
  const patchSummary = (id: string, p: Partial<NoteSummary>) =>
    setNotes((ns) => ns?.map((n) => (n.id === id ? { ...n, ...p } : n)) ?? ns);

  if (error) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{error}</p>;

  const spaceName = new Map(spaces.map((s) => [s.id, s.name]));
  const q = query.trim().toLowerCase();
  const shown = (notes ?? [])
    .filter((n) => (!spaceFilter || n.spaceId === spaceFilter) && (!q || n.title.toLowerCase().includes(q) || n.preview.toLowerCase().includes(q)))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="grid min-h-[75vh] overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-[20rem_1fr]">
      {/* List */}
      <div className={cn("flex min-w-0 flex-col border-border lg:border-r", selected && "hidden lg:flex")}>
        <div className="space-y-2 border-b border-border p-3">
          <div className="flex gap-2">
            <label className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes"
                className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-accent"
              />
            </label>
            <button
              type="button"
              onClick={create}
              title="New note"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              <Plus className="size-4" /> New
            </button>
          </div>
          {spaces.length > 0 && (
            <select
              value={spaceFilter}
              onChange={(e) => setSpaceFilter(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="">All spaces</option>
              {spaces.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          type="button"
          onClick={() => open("notepad")}
          className={cn(
            "flex items-center gap-3 border-b border-border px-4 py-3 text-left transition-colors hover:bg-muted/50",
            selected === "notepad" && "bg-[color-mix(in_oklab,var(--accent)_10%,transparent)]"
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_oklab,var(--accent)_15%,transparent)] text-accent">
            <StickyNote className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium">Notepad</span>
            <span className="block truncate text-xs text-muted-foreground">Quick thoughts, saved as you type</span>
          </span>
        </button>

        {notes === null ? (
          <div className="space-y-2 p-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-muted/60" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <NotebookPen className="size-5" />
            </span>
            <p className="mt-4 font-medium">{notes.length ? "No matching notes" : "No notes yet"}</p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              {notes.length ? "Try another search." : "Write plans, meeting notes and ideas. File them in your spaces."}
            </p>
          </div>
        ) : (
          <ul className="flex-1 divide-y divide-border overflow-y-auto">
            {shown.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => open(n.id)}
                  className={cn(
                    "w-full px-4 py-3 text-left transition-colors hover:bg-muted/50",
                    n.id === selected && "bg-[color-mix(in_oklab,var(--accent)_10%,transparent)]"
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    {n.pinned && <Pin className="size-3 shrink-0 text-accent" />}
                    <span className={cn("truncate text-sm font-medium", !n.title.trim() && "text-muted-foreground")}>{noteTitle(n)}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">{n.preview || "Empty"}</span>
                  <span className="mt-1 block truncate text-[0.7rem] text-muted-foreground">
                    {whenEdited(n.updatedAt)}
                    {n.spaceId && spaceName.get(n.spaceId) && ` · ${spaceName.get(n.spaceId)}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Editor */}
      <div className={cn("flex min-w-0 flex-col", !selected && "hidden lg:flex")}>
        <AnimatePresence mode="wait" initial={false}>
          {selected === "notepad" ? (
            <Fade key="notepad">
              <Notepad onBack={() => open(null)} />
            </Fade>
          ) : selected ? (
            <Fade key={selected}>
              <NoteView
                id={selected}
                spaces={spaces}
                onBack={() => open(null)}
                onChange={patchSummary}
                onDeleted={(id) => {
                  setNotes((ns) => ns?.filter((n) => n.id !== id) ?? ns);
                  open(null);
                }}
              />
            </Fade>
          ) : (
            <Fade key="empty">
              <div className="flex flex-1 flex-col items-center justify-center p-10 text-center text-muted-foreground">
                <NotebookPen className="size-8" />
                <p className="mt-3 text-sm">Open a note, or start a new one.</p>
                <button type="button" onClick={create} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline">
                  <Plus className="size-4" /> New note
                </button>
              </div>
            </Fade>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const Fade = ({ children }: { children: React.ReactNode }) => (
  <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="flex flex-1 flex-col">
    {children}
  </motion.div>
);

function SaveBadge({ state }: { state: SaveState }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs", state === "error" ? "text-destructive" : "text-muted-foreground")}>
      {state === "saving" ? <Loader2 className="size-3 animate-spin" /> : state === "saved" ? <Check className="size-3" /> : null}
      {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : "Not saved, retrying…"}
    </span>
  );
}

/**
 * Saves after a short pause in typing, retries on failure, and saves right
 * away when you leave the note or close the tab.
 */
function useAutosave<T>(save: (v: T) => Promise<void>, delay = 700) {
  const [state, setState] = React.useState<SaveState>("saved");
  const pending = React.useRef<T | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saveRef = React.useRef(save);
  const retry = React.useRef<() => void>(() => {});
  React.useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const flush = React.useCallback(async () => {
    clearTimeout(timer.current);
    const v = pending.current;
    if (v === null) return;
    pending.current = null;
    setState("saving");
    try {
      await saveRef.current(v);
      if (pending.current === null) setState("saved");
    } catch {
      if (pending.current === null) pending.current = v;
      setState("error");
      timer.current = setTimeout(() => retry.current(), 3000);
    }
  }, []);

  React.useEffect(() => {
    retry.current = () => void flush();
  }, [flush]);

  const queue = React.useCallback(
    (v: T) => {
      pending.current = v;
      setState("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), delay);
    },
    [flush, delay]
  );

  React.useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current !== null) {
        void flush();
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void flush();
    };
  }, [flush]);

  return { state, queue };
}

function NoteView({
  id,
  spaces,
  onBack,
  onChange,
  onDeleted,
}: {
  id: string;
  spaces: Space[];
  onBack: () => void;
  onChange: (id: string, p: Partial<NoteSummary>) => void;
  onDeleted: (id: string) => void;
}) {
  const [note, setNote] = React.useState<Note | null>(null);
  const [error, setError] = React.useState("");
  const [folders, setFolders] = React.useState<Folder[]>([]);
  const titleRef = React.useRef<HTMLTextAreaElement>(null);

  const { state, queue } = useAutosave<Partial<Note>>(
    React.useCallback(
      async (patch) => {
        const { note: saved } = await api<{ note: Note }>(`/notes/${id}`, { method: "PATCH", json: patch });
        onChange(id, { updatedAt: saved.updatedAt });
      },
      [id, onChange]
    )
  );
  // Merge quick successive edits into one save.
  const draft = React.useRef<Partial<Note>>({});
  const edit = (p: Partial<Note>) => {
    draft.current = { ...draft.current, ...p };
    const merged = draft.current;
    queue(merged);
    if (p.title !== undefined) onChange(id, { title: p.title });
    if (p.text !== undefined) onChange(id, { preview: p.text.slice(0, 240) });
  };
  React.useEffect(() => {
    if (state === "saved") draft.current = {};
  }, [state]);

  React.useEffect(() => {
    api<{ note: Note }>(`/notes/${id}`)
      .then((r) => setNote(r.note))
      .catch((e: Error) => setError(e.message));
  }, [id]);

  const spaceId = note?.spaceId ?? "";
  React.useEffect(() => {
    if (!spaceId) return;
    api<{ folders: Folder[] }>(`/spaces/${spaceId}`).then((r) => setFolders(r.folders), () => setFolders([]));
  }, [spaceId]);

  // Grow the title box with its text.
  React.useLayoutEffect(() => {
    const t = titleRef.current;
    if (t) {
      t.style.height = "auto";
      t.style.height = `${t.scrollHeight}px`;
    }
  }, [note?.title]);

  if (error) return <p className="p-6 text-sm text-muted-foreground">{error}</p>;
  if (!note) return <div className="m-6 h-40 animate-pulse rounded-xl bg-muted/60" />;

  /** Filing and pinning save at once. */
  const file = async (p: Partial<Note>) => {
    const { note: saved } = await api<{ note: Note }>(`/notes/${id}`, { method: "PATCH", json: p });
    setNote((n) => (n ? { ...n, spaceId: saved.spaceId, folderId: saved.folderId, pinned: saved.pinned } : n));
    onChange(id, { spaceId: saved.spaceId, folderId: saved.folderId, pinned: saved.pinned });
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${noteTitle(note)}"? This can't be undone.`)) return;
    await api(`/notes/${id}`, { method: "DELETE" });
    onDeleted(id);
  };

  const isNew = !note.title && !note.text;

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted lg:hidden">
          <ArrowLeft className="size-4" /> Notes
        </button>
        <select
          value={note.spaceId ?? ""}
          onChange={(e) => {
            if (!e.target.value) setFolders([]);
            void file({ spaceId: e.target.value || null, folderId: null });
          }}
          aria-label="Space"
          className="max-w-[11rem] rounded-md border border-border bg-background px-2 py-1.5 text-xs"
        >
          <option value="">No space</option>
          {spaces.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {note.spaceId && folders.length > 0 && (
          <select
            value={note.folderId ?? ""}
            onChange={(e) => void file({ spaceId: note.spaceId, folderId: e.target.value || null })}
            aria-label="Folder"
            className="max-w-[11rem] rounded-md border border-border bg-background px-2 py-1.5 text-xs"
          >
            <option value="">Top of the space</option>
            {folderOptions(folders).map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        <span className="ml-auto flex items-center gap-1">
          <SaveBadge state={state} />
          <button
            type="button"
            onClick={() => void file({ pinned: !note.pinned })}
            title={note.pinned ? "Unpin" : "Pin to top"}
            className={cn("rounded-md p-2 hover:bg-muted", note.pinned ? "text-accent" : "text-muted-foreground hover:text-foreground")}
          >
            {note.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
          </button>
          <button type="button" onClick={remove} title="Delete note" className="rounded-md p-2 text-muted-foreground hover:bg-[color-mix(in_oklab,var(--destructive)_12%,transparent)] hover:text-destructive">
            <Trash2 className="size-4" />
          </button>
        </span>
      </div>
      <textarea
        ref={titleRef}
        value={note.title}
        onChange={(e) => {
          const title = e.target.value.replace(/\n/g, " ").slice(0, 300);
          setNote({ ...note, title });
          edit({ title });
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (document.querySelector(".note-content") as HTMLElement | null)?.focus();
          }
        }}
        autoFocus={isNew}
        rows={1}
        placeholder="Untitled"
        aria-label="Title"
        className="w-full resize-none overflow-hidden bg-transparent px-5 pt-7 font-display text-3xl font-semibold leading-tight outline-none placeholder:text-muted-foreground/60 sm:px-10 sm:text-4xl"
      />
      <NoteEditor content={note.content} onChange={(content, text) => edit({ content, text })} />
    </div>
  );
}

function Notepad({ onBack }: { onBack: () => void }) {
  const [text, setText] = React.useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = React.useState<string | null>(null);
  const { state, queue } = useAutosave<string>(
    React.useCallback(async (content) => {
      const r = await api<{ notepad: { updatedAt: string } }>("/notes/notepad", { method: "PUT", json: { content } });
      setUpdatedAt(r.notepad.updatedAt);
    }, [])
  );

  React.useEffect(() => {
    api<{ notepad: { content: string; updatedAt: string } }>("/notes/notepad").then(
      (r) => {
        setText(r.notepad.content);
        setUpdatedAt(r.notepad.updatedAt);
      },
      () => setText("")
    );
  }, []);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted lg:hidden">
          <ArrowLeft className="size-4" /> Notes
        </button>
        <span className="inline-flex items-center gap-2 px-2 text-sm font-medium">
          <StickyNote className="size-4 text-accent" /> Notepad
        </span>
        <span className="ml-auto flex items-center gap-3 px-2">
          {updatedAt && state === "saved" && <span className="hidden text-xs text-muted-foreground sm:inline">Edited {whenEdited(updatedAt)}</span>}
          <SaveBadge state={state} />
        </span>
      </div>
      {text === null ? (
        <div className="m-6 h-40 animate-pulse rounded-xl bg-muted/60" />
      ) : (
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            queue(e.target.value);
          }}
          autoFocus
          placeholder="Jot anything down. It saves as you type."
          aria-label="Notepad"
          className="min-h-[60vh] flex-1 resize-none bg-transparent px-5 py-6 font-mono text-[0.95rem] leading-relaxed outline-none placeholder:text-muted-foreground/60 sm:px-10"
        />
      )}
    </div>
  );
}

export default function NotesPage() {
  return (
    <Suspense>
      <NotesView />
    </Suspense>
  );
}
