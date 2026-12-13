"use client";

import * as React from "react";
import { FileUp, Link2, Loader2, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { formatBytes, uploadFile } from "@/lib/files";
import { kinds, tracksProgress, type LinkPreview, type Resource, type ResourceKind, type ResourceStatus } from "@/lib/library";
import { childrenOf, type Folder, type Space } from "@/lib/spaces";
import { cn } from "@/lib/utils";
import { FormActions, Modal, fieldClass } from "./modal";

const DOC_TYPES = ".pdf,.epub,.doc,.docx,.ppt,.pptx,.txt";

/** Add a resource (link or file), or edit one when `resource` is given. */
export function ResourceForm({
  open,
  onClose,
  resource,
  defaults,
  onSaved,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  resource?: Resource;
  defaults?: { spaceId?: string | null; folderId?: string | null; kind?: ResourceKind };
  onSaved: (r: Resource) => void;
  onDeleted?: (id: string) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={resource ? "Edit" : "Add to your library"}>
      {open && <Fields key={resource?.id ?? "new"} resource={resource} defaults={defaults} onClose={onClose} onSaved={onSaved} onDeleted={onDeleted} />}
    </Modal>
  );
}

function Fields({
  resource: r,
  defaults,
  onClose,
  onSaved,
  onDeleted,
}: {
  resource?: Resource;
  defaults?: { spaceId?: string | null; folderId?: string | null; kind?: ResourceKind };
  onClose: () => void;
  onSaved: (r: Resource) => void;
  onDeleted?: (id: string) => void;
}) {
  const [mode, setMode] = React.useState<"link" | "file">(r?.filePath ? "file" : "link");
  const [url, setUrl] = React.useState(r?.url ?? "");
  const [file, setFile] = React.useState<{ path: string; name: string; size: number } | null>(
    r?.filePath ? { path: r.filePath, name: r.fileName ?? "File", size: r.fileSize ?? 0 } : null
  );
  const [title, setTitle] = React.useState(r?.title ?? "");
  const [kind, setKind] = React.useState<ResourceKind>(r?.kind ?? defaults?.kind ?? "article");
  const [status, setStatus] = React.useState<ResourceStatus>(r?.status ?? "want");
  const [progress, setProgress] = React.useState(r?.progress ?? 0);
  const [author, setAuthor] = React.useState(r?.author ?? "");
  const [notes, setNotes] = React.useState(r?.notes ?? "");
  const [meta, setMeta] = React.useState({ description: r?.description ?? null, image: r?.image ?? null, siteName: r?.siteName ?? null });
  const [spaceId, setSpaceId] = React.useState(r?.spaceId ?? defaults?.spaceId ?? "");
  const [folderId, setFolderId] = React.useState(r?.folderId ?? defaults?.folderId ?? "");
  const [spaces, setSpaces] = React.useState<Space[]>([]);
  const [folders, setFolders] = React.useState<Folder[]>([]);
  const [previewing, setPreviewing] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const lastPreviewed = React.useRef(r?.url ?? "");

  React.useEffect(() => {
    api<{ spaces: Space[] }>("/spaces").then((x) => setSpaces(x.spaces), () => {});
  }, []);
  React.useEffect(() => {
    if (!spaceId) return;
    api<{ folders: Folder[] }>(`/spaces/${spaceId}`).then((x) => setFolders(x.folders), () => setFolders([]));
  }, [spaceId]);

  const preview = async (link: string) => {
    if (!/^https?:\/\/\S+\.\S+/.test(link) || link === lastPreviewed.current) return;
    lastPreviewed.current = link;
    setPreviewing(true);
    try {
      const { preview: p } = await api<{ preview: LinkPreview }>(`/resources/preview?url=${encodeURIComponent(link)}`);
      setMeta({ description: p.description, image: p.image?.startsWith("https://") ? p.image : null, siteName: p.siteName });
      if (p.title) setTitle(p.title);
      if (p.author) setAuthor(p.author);
      if (!r) setKind(p.kind === "link" ? (defaults?.kind ?? "article") : p.kind);
    } catch {
      /* no preview; fill in by hand */
    }
    setPreviewing(false);
  };

  const pickFile = async (f: File) => {
    setError("");
    setUploading(true);
    try {
      const up = await uploadFile(f, "document");
      setFile(up);
      if (!title) setTitle(f.name.replace(/\.\w+$/, "").replace(/[-_]+/g, " "));
      if (!r) setKind(/\.epub$/i.test(f.name) ? "book" : "document");
    } catch (e) {
      setError((e as Error).message);
    }
    setUploading(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const json = {
      title,
      kind,
      status,
      progress: status === "done" ? 100 : status === "want" ? 0 : progress,
      author: author || null,
      notes: notes || null,
      spaceId: spaceId || null,
      folderId: folderId || null,
      ...(mode === "link"
        ? { url: url.trim() || null, filePath: null, fileName: null, fileSize: null, ...meta }
        : { url: null, filePath: file?.path ?? null, fileName: file?.name ?? null, fileSize: file?.size ?? null, description: null, image: null, siteName: null }),
    };
    try {
      const res = r
        ? await api<{ resource: Resource }>(`/resources/${r.id}`, { method: "PATCH", json })
        : await api<{ resource: Resource }>("/resources", { method: "POST", json });
      onSaved(res.resource);
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!r || !window.confirm(`Delete "${r.title}"?${r.filePath ? " The uploaded file is deleted too." : ""}`)) return;
    await api(`/resources/${r.id}`, { method: "DELETE" });
    onDeleted?.(r.id);
    onClose();
  };

  const labels = kinds[kind].status;

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
        {(["link", "file"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-medium transition-colors",
              mode === m ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {m === "link" ? <Link2 className="size-4" /> : <FileUp className="size-4" />}
            {m === "link" ? "Paste a link" : "Upload a file"}
          </button>
        ))}
      </div>

      {mode === "link" ? (
        <div>
          <div className="relative">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onBlur={() => preview(url.trim())}
              onPaste={(e) => {
                const t = e.clipboardData.getData("text").trim();
                setTimeout(() => preview(t), 0);
              }}
              type="url"
              required
              placeholder="https://… an article, YouTube video, course, book"
              className={cn(fieldClass, "pr-9")}
            />
            {previewing && <Loader2 className="absolute right-3 top-3 size-4 animate-spin text-muted-foreground" />}
          </div>
          {(meta.image || meta.description) && (
            <div className="mt-3 flex gap-3 rounded-xl border border-border bg-background p-2.5">
              {meta.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={meta.image} alt="" referrerPolicy="no-referrer" className="h-16 w-24 shrink-0 rounded-md object-cover" />
              )}
              <div className="min-w-0 text-xs">
                <p className="font-medium text-muted-foreground">{meta.siteName}</p>
                <p className="mt-0.5 line-clamp-3 text-muted-foreground">{meta.description}</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <label
          className={cn(
            "flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border bg-background p-4 text-sm transition-colors hover:border-accent",
            uploading && "pointer-events-none opacity-70"
          )}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f) void pickFile(f);
          }}
        >
          {uploading ? <Loader2 className="size-5 shrink-0 animate-spin text-accent" /> : <FileUp className="size-5 shrink-0 text-accent" />}
          <span className="min-w-0">
            <span className="block truncate font-medium">{uploading ? "Uploading…" : file ? file.name : "Choose or drop a file"}</span>
            <span className="text-xs text-muted-foreground">{file ? formatBytes(file.size) : "PDF, EPUB, Word, PowerPoint or text · up to 100 MB"}</span>
          </span>
          <input
            type="file"
            accept={DOC_TYPES}
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void pickFile(f);
              e.target.value = "";
            }}
          />
        </label>
      )}

      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={300} className={fieldClass} />
      </label>

      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-muted-foreground">Type</legend>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(kinds) as ResourceKind[]).map((k) => {
            const K = kinds[k].Icon;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                aria-pressed={kind === k}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-pressed:border-accent aria-pressed:bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] aria-pressed:text-foreground"
              >
                <K className="size-3.5" /> {kinds[k].label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-muted-foreground">Status</legend>
        <div className="grid grid-cols-3 gap-2">
          {(["want", "active", "done"] as const).map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              aria-pressed={status === s}
              className="rounded-lg border border-border py-2 text-sm text-muted-foreground transition-colors hover:text-foreground aria-pressed:border-accent aria-pressed:bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] aria-pressed:font-medium aria-pressed:text-foreground"
            >
              {labels[i]}
            </button>
          ))}
        </div>
      </fieldset>

      {tracksProgress(kind) && status === "active" && (
        <label className="block">
          <span className="mb-1.5 flex justify-between text-xs font-medium text-muted-foreground">
            Progress <span className="nums text-foreground">{progress}%</span>
          </span>
          <input type="range" min={0} max={100} step={5} value={progress} onChange={(e) => setProgress(+e.target.value)} className="w-full accent-[var(--accent)]" />
        </label>
      )}

      {(kind === "book" || kind === "course" || author) && (
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{kind === "course" ? "Teacher or provider" : "Author"}</span>
          <input value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={200} className={fieldClass} />
        </label>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Space</span>
          <select
            value={spaceId}
            onChange={(e) => {
              setSpaceId(e.target.value);
              setFolderId("");
              if (!e.target.value) setFolders([]);
            }}
            className={fieldClass}
          >
            <option value="">No space</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Folder</span>
          <select value={folderId} onChange={(e) => setFolderId(e.target.value)} disabled={!spaceId} className={cn(fieldClass, "disabled:opacity-50")}>
            <option value="">{spaceId ? "Top of the space" : "Choose a space first"}</option>
            {folderOptions(folders).map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Notes</span>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={20000} placeholder="Key ideas, why it matters…" className={cn(fieldClass, "resize-y")} />
      </label>

      {r && (
        <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-destructive">
          <Trash2 className="size-4" /> Delete
        </button>
      )}
      <FormActions busy={busy || uploading} label={r ? "Save" : "Add"} onCancel={onClose} error={error} />
    </form>
  );
}

/** Folders as an indented list for a <select>. */
function folderOptions(folders: Folder[]) {
  const out: { id: string; label: string }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const f of childrenOf(folders, parent)) {
      out.push({ id: f.id, label: `${"   ".repeat(depth)}${f.name}` });
      walk(f.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}
