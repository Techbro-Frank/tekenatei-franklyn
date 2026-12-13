"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Download, ExternalLink, Play } from "lucide-react";
import { kinds, statusLabel, tracksProgress, youtubeId, type Resource } from "@/lib/library";
import { formatBytes } from "@/lib/files";
import { cn } from "@/lib/utils";
import { Modal } from "./modal";

const statusTone = {
  want: "text-muted-foreground border-border",
  active: "text-accent border-[color-mix(in_oklab,var(--accent)_45%,var(--border))]",
  done: "text-emerald-500 border-[color-mix(in_oklab,#10b981_45%,var(--border))]",
};

/** A preview card for a library item. Videos from YouTube play inside the page. */
export function ResourceCard({ r, onOpen, spaceName }: { r: Resource; onOpen: () => void; spaceName?: string }) {
  const [playing, setPlaying] = React.useState(false);
  const { Icon, label } = kinds[r.kind];
  const yt = youtubeId(r.url);
  const href = r.fileUrl ?? r.url;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.25 }}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-[border-color,box-shadow] hover:border-[color-mix(in_oklab,var(--accent)_40%,var(--border))] hover:shadow-lg"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-muted/50">
        {r.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={r.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <span className="bg-spotlight flex size-full items-center justify-center text-muted-foreground">
            <Icon className="size-9" />
          </span>
        )}
        {yt ? (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play ${r.title}`}
            className="absolute inset-0 flex items-center justify-center bg-black/10 transition-colors hover:bg-black/30"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-black/70 text-white shadow-xl transition-transform group-hover:scale-110">
              <Play className="ml-0.5 size-6 fill-current" />
            </span>
          </button>
        ) : (
          <button type="button" onClick={onOpen} aria-label={`Open ${r.title}`} className="absolute inset-0" />
        )}
        <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[0.7rem] font-medium text-white backdrop-blur">
          <Icon className="size-3" /> {label}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <button type="button" onClick={onOpen} className="text-left">
          <span className="line-clamp-2 font-semibold leading-snug hover:text-accent">{r.title}</span>
        </button>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {[r.author, r.siteName ?? (r.fileName && `${r.fileName}${r.fileSize ? ` · ${formatBytes(r.fileSize)}` : ""}`), spaceName].filter(Boolean).join(" · ")}
        </p>
        {r.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{r.description}</p>}

        {tracksProgress(r.kind) && r.status !== "want" && (
          <div className="mt-3">
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div className={cn("h-full rounded-full transition-[width] duration-500", r.status === "done" ? "bg-emerald-500" : "bg-accent")} style={{ width: `${r.progress}%` }} />
            </div>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-medium", statusTone[r.status])}>
            {statusLabel(r)}
            {tracksProgress(r.kind) && r.status === "active" && <span className="nums"> · {r.progress}%</span>}
          </span>
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {r.fileUrl ? <Download className="size-3.5" /> : <ExternalLink className="size-3.5" />}
              {r.fileUrl ? "Open file" : "Open"}
            </a>
          )}
        </div>
      </div>

      {yt && (
        <Modal open={playing} onClose={() => setPlaying(false)} title={r.title} wide>
          <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
            {playing && (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`}
                title={r.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="size-full"
              />
            )}
          </div>
        </Modal>
      )}
    </motion.li>
  );
}
