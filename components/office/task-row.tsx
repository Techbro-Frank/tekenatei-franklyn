"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Bell, CalendarClock, Check, Repeat } from "lucide-react";
import { api } from "@/lib/api";
import { isOverdue, personColor, tasksChanged, whenLabel, type Person, type Task } from "@/lib/tasks";
import { cn } from "@/lib/utils";

const ring = { high: "border-rose-500", medium: "border-amber-500", low: "border-muted-foreground/50" };

/** Finish (or reopen) a task. Repeating tasks move on to their next date. */
export async function toggleDone(t: Task) {
  const { task } = await api<{ task: Task }>(`/tasks/${t.id}`, { method: "PATCH", json: { status: t.status === "done" ? "todo" : "done" } });
  tasksChanged();
  return task;
}

export function TaskRow({
  task: t,
  people,
  spaceName,
  onOpen,
  onChange,
}: {
  task: Task;
  people: Person[];
  spaceName?: string;
  onOpen: () => void;
  onChange: (t: Task) => void;
}) {
  const [busy, setBusy] = React.useState(false);
  const done = t.status === "done";
  const person = people.find((p) => p.id === t.personId);
  const overdue = isOverdue({ task: t, start: t.startAt ? new Date(t.startAt) : null });

  const toggle = async () => {
    setBusy(true);
    // Show it ticked straight away.
    onChange({ ...t, status: done ? "todo" : "done" });
    try {
      onChange(await toggleDone(t));
    } catch {
      onChange(t);
    }
    setBusy(false);
  };

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 16 }}
      transition={{ duration: 0.22 }}
      className="group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-muted/50"
    >
      {t.kind === "event" ? (
        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center text-muted-foreground">
          <CalendarClock className="size-4" />
        </span>
      ) : (
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-label={done ? `Mark "${t.title}" not done` : `Mark "${t.title}" done`}
          className={cn(
            "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-all",
            done ? "border-emerald-500 bg-emerald-500 text-white" : cn(ring[t.priority], "hover:bg-muted")
          )}
        >
          {done && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 20 }}>
              <Check className="size-3" strokeWidth={3} />
            </motion.span>
          )}
        </button>
      )}
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <span className={cn("block text-sm leading-snug", done && "text-muted-foreground line-through")}>{t.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
          {t.startAt && <span className={cn(overdue && "font-medium text-rose-500")}>{whenLabel(t)}</span>}
          {t.repeat !== "none" && <Repeat className="size-3" aria-label="Repeats" />}
          {t.remindMinutes !== null && t.startAt && <Bell className="size-3" aria-label="Reminder set" />}
          {person && !person.isSelf && (
            <span className="inline-flex items-center gap-1">
              <span className="size-1.5 rounded-full" style={{ background: personColor(person) }} />
              {person.name}
            </span>
          )}
          {spaceName && <span className="truncate">{spaceName}</span>}
          {t.status === "active" && <span className="font-medium text-accent">In progress</span>}
        </span>
      </button>
    </motion.li>
  );
}
