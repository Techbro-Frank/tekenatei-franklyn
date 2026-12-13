"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { api } from "@/lib/api";
import { spaceColors, spaceIcons, spaceStyle, type Space } from "@/lib/spaces";
import { cn } from "@/lib/utils";
import { SpaceGlyph } from "@/components/office/space-glyph";
import { FormActions, Modal, fieldClass } from "./modal";

/** Create a space, or edit one when `space` is given. */
export function SpaceForm({
  open,
  onClose,
  space,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  space?: Space;
  onSaved: (s: Space) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={space ? "Edit space" : "New space"}>
      {/* Keyed so the fields reset each time it opens. */}
      {open && <SpaceFields key={space?.id ?? "new"} space={space} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}

function SpaceFields({ space, onClose, onSaved }: { space?: Space; onClose: () => void; onSaved: (s: Space) => void }) {
  const [name, setName] = React.useState(space?.name ?? "");
  const [description, setDescription] = React.useState(space?.description ?? "");
  const [icon, setIcon] = React.useState(space?.icon ?? "folder");
  const [color, setColor] = React.useState(space?.color ?? "blue");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const json = { name, description, icon, color };
      const r = space
        ? await api<{ space: Space }>(`/spaces/${space.id}`, { method: "PATCH", json })
        : await api<{ space: Space }>("/spaces", { method: "POST", json });
      onSaved(r.space);
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} style={spaceStyle(color)}>
      <div className="flex items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--space)_16%,transparent)] text-[var(--space)] transition-colors">
          <SpaceGlyph icon={icon} className="size-6" />
        </span>
        <label className="min-w-0 flex-1">
          <span className="sr-only">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder="Space name" className={cn(fieldClass, "text-base font-medium")} />
        </label>
      </div>

      <label className="mt-4 block">
        <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Description</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          rows={2}
          placeholder="What this space is for"
          className={cn(fieldClass, "resize-none")}
        />
      </label>

      <fieldset className="mt-4">
        <legend className="mb-2 text-xs font-medium text-muted-foreground">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(spaceColors).map(([key, hex]) => (
            <button
              key={key}
              type="button"
              onClick={() => setColor(key)}
              aria-label={key}
              aria-pressed={color === key}
              className="flex size-8 items-center justify-center rounded-full ring-offset-2 ring-offset-card transition-transform hover:scale-110 aria-pressed:ring-2 aria-pressed:ring-foreground/60"
              style={{ background: hex }}
            >
              {color === key && <Check className="size-4 text-white" />}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="mb-2 text-xs font-medium text-muted-foreground">Icon</legend>
        <div className="grid grid-cols-8 gap-1.5">
          {Object.entries(spaceIcons).map(([key, I]) => (
            <button
              key={key}
              type="button"
              onClick={() => setIcon(key)}
              aria-label={key}
              aria-pressed={icon === key}
              className="flex aspect-square items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-pressed:border-[var(--space)] aria-pressed:bg-[color-mix(in_oklab,var(--space)_14%,transparent)] aria-pressed:text-[var(--space)]"
            >
              <I className="size-[1.1rem]" />
            </button>
          ))}
        </div>
      </fieldset>

      <FormActions busy={busy} label={space ? "Save changes" : "Create space"} onCancel={onClose} error={error} />
    </form>
  );
}
