"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { ArrowRight, CalendarCheck, ListChecks, Plus } from "lucide-react";
import { api } from "@/lib/api";
import { startOfDay, type Task } from "@/lib/tasks";
import { TaskForm } from "./task-form";
import { TaskRow } from "./task-row";
import { usePlanner } from "./use-planner";

/**
 * A short task list: "today" (overdue + due today, for the dashboard) or
 * everything open in one space (for a space page).
 */
export function TaskPanel({ mode, spaceId }: { mode: "today" | "space"; spaceId?: string }) {
  const { people, setPeople, spaces } = usePlanner();
  const [tasks, setTasks] = React.useState<Task[] | null>(null);
  const [editing, setEditing] = React.useState<Task | "new" | null>(null);

  React.useEffect(() => {
    const load = () =>
      api<{ tasks: Task[] }>(spaceId ? `/tasks?spaceId=${spaceId}` : "/tasks").then(
        (r) => setTasks(r.tasks),
        () => setTasks([])
      );
    void load();
    window.addEventListener("office:tasks-changed", load);
    return () => window.removeEventListener("office:tasks-changed", load);
  }, [spaceId]);

  const put = (t: Task) => setTasks((ts) => (ts?.some((x) => x.id === t.id) ? ts.map((x) => (x.id === t.id ? t : x)) : [...(ts ?? []), t]));
  const tomorrow = startOfDay(new Date()).getTime() + 86400000;
  const shown = (tasks ?? [])
    .filter((t) =>
      mode === "today"
        ? t.startAt && new Date(t.startAt).getTime() < tomorrow && (t.status !== "done" || (t.completedAt && new Date(t.completedAt) >= startOfDay(new Date())))
        : t.status !== "done"
    )
    .sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || (a.startAt ?? "~").localeCompare(b.startAt ?? "~"));
  const spaceName = new Map(spaces.map((s) => [s.id, s.name]));

  const header =
    mode === "today" ? (
      <>
        <h3 className="flex items-center gap-2 font-semibold">
          <CalendarCheck className="size-4 text-accent" /> Today
        </h3>
        <span className="flex items-center gap-3">
          <button type="button" onClick={() => setEditing("new")} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <Plus className="size-3.5" /> Add
          </button>
          <Link href="/office/tasks" className="inline-flex items-center gap-1 text-sm text-accent underline-offset-4 hover:underline">
            All tasks <ArrowRight className="size-3.5" />
          </Link>
        </span>
      </>
    ) : (
      <>
        <h4 className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Tasks {tasks && <span className="nums">· {shown.length}</span>}
        </h4>
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Plus className="size-4" /> Add task
        </button>
      </>
    );

  return (
    <div className={mode === "today" ? "min-w-0 rounded-2xl border border-border bg-card" : "mt-8"}>
      <div className={mode === "today" ? "flex items-center justify-between border-b border-border px-5 py-4 sm:px-6" : "flex items-center justify-between gap-3"}>
        {header}
      </div>
      {tasks === null ? (
        <div className={mode === "today" ? "space-y-2 p-4" : "mt-3"}>
          <div className="h-12 animate-pulse rounded-xl bg-muted/60" />
        </div>
      ) : shown.length === 0 ? (
        <button
          type="button"
          onClick={() => setEditing("new")}
          className={
            mode === "today"
              ? "flex w-full flex-col items-center px-6 py-10 text-center text-sm text-muted-foreground hover:text-foreground"
              : "mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground transition-colors hover:border-[var(--space)] hover:text-[var(--space)]"
          }
        >
          <ListChecks className={mode === "today" ? "mb-2 size-6" : "size-4"} />
          {mode === "today" ? "Nothing due today. Add something?" : "Add a task for this space"}
        </button>
      ) : (
        <ul className={mode === "today" ? "p-2" : "mt-2"}>
          <AnimatePresence initial={false}>
            {shown.slice(0, mode === "today" ? 8 : 50).map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                people={people}
                spaceName={mode === "today" && t.spaceId ? spaceName.get(t.spaceId) : undefined}
                onOpen={() => setEditing(t)}
                onChange={put}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}
      <TaskForm
        open={!!editing}
        onClose={() => setEditing(null)}
        task={editing && editing !== "new" ? editing : undefined}
        defaults={{ spaceId, date: mode === "today" ? startOfDay(new Date()) : undefined }}
        people={people}
        spaces={spaces}
        onSaved={put}
        onDeleted={(id) => setTasks((ts) => ts?.filter((t) => t.id !== id) ?? ts)}
        onPeopleChange={setPeople}
      />
    </div>
  );
}
