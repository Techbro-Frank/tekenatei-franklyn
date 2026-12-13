"use client";

import * as React from "react";
import { ClipboardPaste, ImagePlus, Loader2, X } from "lucide-react";
import { uploadFile } from "@/lib/files";
import { cn } from "@/lib/utils";

export interface PickedImage {
  /** Uploaded picture (private file store). */
  path: string | null;
  /** Or a picture from the web. */
  url: string | null;
  /** What to show now. */
  preview: string | null;
}

export const noImage: PickedImage = { path: null, url: null, preview: null };

/**
 * Add a picture by pasting it (copy any image, then Ctrl/⌘+V anywhere in the
 * form), pasting a picture's link, dropping a file, or choosing one.
 */
export function ImagePicker({ value, onChange, className }: { value: PickedImage; onChange: (v: PickedImage) => void; className?: string }) {
  const input = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [drag, setDrag] = React.useState(false);

  const take = React.useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) return setError("That isn't a picture.");
      setError("");
      setBusy(true);
      const local = URL.createObjectURL(file);
      onChange({ path: null, url: null, preview: local });
      try {
        const { path } = await uploadFile(file, "image");
        onChange({ path, url: null, preview: local });
      } catch (e) {
        setError((e as Error).message);
        onChange(noImage);
      }
      setBusy(false);
    },
    [onChange]
  );

  // Paste anywhere while this picker is on screen.
  React.useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        void take(file);
        return;
      }
      const text = e.clipboardData?.getData("text")?.trim() ?? "";
      const target = e.target as HTMLElement;
      // A pasted picture link (when not typing into another field).
      if (/^https:\/\/\S+\.(?:jpe?g|png|webp|gif|avif)(?:\?\S*)?$/i.test(text) && !(target.closest("input, textarea") && target !== input.current)) {
        e.preventDefault();
        onChange({ path: null, url: text, preview: text });
      }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [take, onChange]);

  return (
    <div className={className}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => !value.preview && input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !value.preview && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files[0];
          if (f) void take(f);
        }}
        className={cn(
          "group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-background text-center outline-none transition-colors focus-visible:border-accent",
          !value.preview && "cursor-pointer hover:border-accent",
          drag && "border-accent bg-[color-mix(in_oklab,var(--accent)_8%,transparent)]"
        )}
      >
        {value.preview ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value.preview} alt="" className="size-full object-cover" />
            {busy && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                <Loader2 className="size-6 animate-spin" />
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(noImage);
              }}
              aria-label="Remove picture"
              className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
            >
              <X className="size-4" />
            </button>
          </>
        ) : (
          <span className="px-4 text-sm text-muted-foreground">
            <ImagePlus className="mx-auto size-6" />
            <span className="mt-2 block font-medium text-foreground">Add a picture</span>
            <span className="mt-1 flex items-center justify-center gap-1.5 text-xs">
              <ClipboardPaste className="size-3.5" /> Paste it (Ctrl/⌘ + V), drop it here or click
            </span>
          </span>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void take(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
