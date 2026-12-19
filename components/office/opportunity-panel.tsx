"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarClock, CalendarDays, Check, CopyPlus, ExternalLink, Lightbulb, ListPlus, Loader2, MapPin, Pencil, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { colorVars, swatchBg } from "@/lib/expenses";
import {
  countdown,
  dateStatusLabel,
  fitLabel,
  fmtDay,
  fmtRange,
  groupOf,
  statuses,
  todayKey,
  yes,
  type Opportunity,
  type OppStatus,
} from "@/lib/opportunities";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border pt-4">
      <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{title}</h3>
      <div className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">{children}</div>
    </section>
  );
}

function Answer({ label, value }: { label: string; value: string | null }) {
  const ok = yes(value);
  const no = !!value && /^no/i.test(value);
  return (
    <div className="rounded-lg border border-border px-3 py-2">
      <p className="text-[0.65rem] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn("mt-0.5 flex items-center gap-1 text-sm font-medium", ok ? "text-success" : no ? "text-muted-foreground" : "")}>
        {ok ? <Check className="size-3.5" /> : no ? <X className="size-3.5" /> : null}
        {value ?? "Not stated"}
      </p>
    </div>
  );
}

/** The side panel with everything about one opportunity, its status and your notes. */
export function OpportunityPanel({
  item,
  onClose,
  onChange,
  onEdit,
  onCreated,
  onDeleted,
}: {
  item: Opportunity | null;
  onClose: () => void;
  onChange: (o: Opportunity) => void;
  onEdit: (o: Opportunity) => void;
  onCreated: (o: Opportunity) => void;
  onDeleted: (id: string) => void;
}) {
  const reduce = useReducedMotion();

  React.useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  return (
    <AnimatePresence>
      {item && (
        <>
          <motion.div key="scrim" className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label={item.name}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-border bg-card shadow-elevated"
            initial={reduce ? { opacity: 0 } : { x: "100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ type: "tween", duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <PanelBody key={item.id} o={item} onClose={onClose} onChange={onChange} onEdit={onEdit} onCreated={onCreated} onDeleted={onDeleted} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function PanelBody({
  o,
  onClose,
  onChange,
  onEdit,
  onCreated,
  onDeleted,
}: {
  o: Opportunity;
  onClose: () => void;
  onChange: (o: Opportunity) => void;
  onEdit: (o: Opportunity) => void;
  onCreated: (o: Opportunity) => void;
  onDeleted: (id: string) => void;
}) {
  const group = groupOf(o.category);
  const [notes, setNotes] = React.useState(o.notes ?? "");
  const [saved, setSaved] = React.useState<"idle" | "saving" | "saved">("idle");
  const [taskState, setTaskState] = React.useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = React.useState("");
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const today = todayKey();
  const range = fmtRange(o.startDate, o.endDate);

  const patch = async (json: Partial<Opportunity>) => {
    setError("");
    try {
      const { opportunity } = await api<{ opportunity: Opportunity }>(`/opportunities/${o.id}`, { method: "PATCH", json });
      onChange(opportunity);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };

  const typeNotes = (v: string) => {
    setNotes(v);
    setSaved("saving");
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => void patch({ notes: v }).then((ok) => setSaved(ok ? "saved" : "idle")), 800);
  };
  React.useEffect(() => () => clearTimeout(timerRef.current), []);

  const addTask = async () => {
    setTaskState("busy");
    const due = o.deadline && o.deadline >= today ? o.deadline : o.startDate && o.startDate >= today ? o.startDate : null;
    try {
      await api("/tasks", {
        method: "POST",
        json: {
          title: o.nextAction ? `${o.name}: ${o.nextAction}`.slice(0, 300) : `Follow up: ${o.name}`.slice(0, 300),
          description: [o.link, o.deadline ? `Deadline: ${fmtDay(o.deadline, true)}` : ""].filter(Boolean).join("\n") || undefined,
          startAt: due ? new Date(`${due}T09:00:00`).toISOString() : undefined,
          allDay: true,
          priority: o.fit === "very_high" || o.fit === "high" ? "high" : "medium",
          remindMinutes: due ? 0 : undefined,
        },
      });
      setTaskState("done");
      if (o.status === "not_started") void patch({ status: "interested" });
    } catch (e) {
      setError((e as Error).message);
      setTaskState("idle");
    }
  };

  const copy = async () => {
    try {
      const { opportunity } = await api<{ opportunity: Opportunity }>(`/opportunities/${o.id}/next-year`, { method: "POST" });
      onCreated(opportunity);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const remove = async () => {
    if (!window.confirm(`Delete "${o.name}"?`)) return;
    try {
      await api(`/opportunities/${o.id}`, { method: "DELETE" });
      onDeleted(o.id);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <>
      <header className="border-b border-border p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p style={colorVars(group.color)} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 text-foreground">
                <span className={cn("size-2 rounded-full", swatchBg)} /> {o.category}
              </span>
              {o.type && <span>· {o.type}</span>}
              {o.code && <span className="rounded border border-border px-1.5 text-[0.65rem]">{o.code}</span>}
            </p>
            <h2 className="mt-2 font-display text-xl font-semibold leading-snug sm:text-2xl">{o.name}</h2>
            {o.organiser && <p className="mt-1 text-sm text-muted-foreground">{o.organiser}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {o.deadline && (
            <p className={cn("flex items-center gap-2 rounded-lg border px-3 py-2", o.deadline >= today ? "border-[color-mix(in_oklab,var(--destructive)_40%,var(--border))]" : "border-border text-muted-foreground")}>
              <CalendarClock className="size-4 shrink-0" />
              <span>
                <span className="font-semibold">Deadline {fmtDay(o.deadline, true)}</span> <span className="text-muted-foreground">({countdown(o.deadline)})</span>
              </span>
            </p>
          )}
          {range && (
            <p className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
              <CalendarDays className="size-4 shrink-0" />
              <span>
                {range}
                {o.startDate && o.startDate >= today && <span className="text-muted-foreground"> ({countdown(o.startDate)})</span>}
              </span>
            </p>
          )}
          {o.location && (
            <p className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 sm:col-span-2">
              <MapPin className="size-4 shrink-0" /> {o.location}
            </p>
          )}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Dates: {dateStatusLabel[o.dateStatus]} · Fit for you: <span className="font-semibold text-foreground">{fitLabel(o.fit)}</span>
        </p>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
        {/* Status */}
        <div>
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">My status</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {statuses.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => void patch({ status: s.id as OppStatus })}
                aria-pressed={o.status === s.id}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  o.status === s.id ? "border-accent bg-accent text-accent-foreground" : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {o.nextAction && (
          <div className="rounded-xl border border-[color-mix(in_oklab,var(--accent)_40%,var(--border))] bg-[color-mix(in_oklab,var(--accent)_8%,transparent)] p-4">
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-accent">Next action</p>
            <p className="mt-1 text-sm">{o.nextAction}</p>
            <button type="button" onClick={() => void addTask()} disabled={taskState !== "idle"} className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-70">
              {taskState === "busy" ? <Loader2 className="size-3.5 animate-spin" /> : taskState === "done" ? <Check className="size-3.5" /> : <ListPlus className="size-3.5" />}
              {taskState === "done" ? "Added to your tasks" : "Add to my tasks"}
            </button>
          </div>
        )}

        {o.description && <Section title="What it is">{o.description}</Section>}
        {o.benefit && <Section title="Prize, funding or benefit">{o.benefit}</Section>}
        {o.cost && <Section title="Cost to attend">{o.cost}</Section>}
        {o.eligibility && <Section title="Eligibility">{o.eligibility}</Section>}
        <div className="grid gap-2 sm:grid-cols-3">
          <Answer label="Students" value={o.students} />
          <Answer label="Graduates / NYSC" value={o.graduates} />
          <Answer label="Nigeria / Niger Delta" value={o.region} />
        </div>
        {o.fitNote && <Section title="Why it fits / watch-outs">{o.fitNote}</Section>}
        {o.projectIdeas && (
          <Section title="Project ideas to bring">
            <span className="flex gap-2">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-accent" /> {o.projectIdeas}
            </span>
          </Section>
        )}

        <section className="border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">My notes</h3>
            <span className="text-xs text-muted-foreground">{saved === "saving" ? "Saving…" : saved === "saved" ? "Saved" : ""}</span>
          </div>
          <textarea value={notes} onChange={(e) => typeNotes(e.target.value)} rows={4} placeholder="Ticket bought? Who to meet? Documents to prepare…" className="mt-2 w-full resize-y rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent" />
        </section>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <footer className="flex flex-wrap items-center gap-2 border-t border-border p-4 sm:px-6">
        {o.link && (
          <a href={o.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
            Official site <ExternalLink className="size-3.5" />
          </a>
        )}
        <button type="button" onClick={() => onEdit(o)} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
          <Pencil className="size-3.5" /> Edit
        </button>
        <button type="button" onClick={() => void copy()} title="Make a copy for next year's edition" className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
          <CopyPlus className="size-3.5" /> Copy to next year
        </button>
        <button type="button" onClick={() => void remove()} aria-label="Delete" className="ml-auto flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
          <Trash2 className="size-4" />
        </button>
      </footer>
    </>
  );
}
