"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { BellRing, CalendarDays, ListChecks, Plus, Users } from "lucide-react";
import { api } from "@/lib/api";
import { addDays, personColor, startOfDay, tasksChanged, type Person, type Task } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/office/modal";
import { TaskForm } from "@/components/office/task-form";
import { TaskRow } from "@/components/office/task-row";
import { usePlanner } from "@/components/office/use-planner";
import { useOpenParam } from "@/lib/use-open-param";

type When = "today" | "tomorrow" | "none";
const noop = () => () => {};

export default function TasksPage() {
  const { people, setPeople, spaces } = usePlanner();
  const [tasks, setTasks] = React.useState<Task[] | null>(null);
  const [error, setError] = React.useState("");
  const [personFilter, setPersonFilter] = React.useState<string>("all");
  const [editing, setEditing] = React.useState<Task | "new" | null>(null);

  useOpenParam(tasks, (id) => {
    const found = tasks?.find((x) => x.id === id);
    if (found) setEditing(found);
    return !!found;
  });
  const [managing, setManaging] = React.useState(false);
  const [quick, setQuick] = React.useState("");
  const [when, setWhen] = React.useState<When>("today");
  // Browser notification permission ("granted" on the server, so nothing flashes).
  const permission = React.useSyncExternalStore(
    noop,
    () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission),
    () => "granted"
  );
  const [asked, setAsked] = React.useState(false);

  const load = React.useCallback(() => {
    api<{ tasks: Task[] }>("/tasks")
      .then((r) => setTasks(r.tasks))
      .catch((e: Error) => setError(e.message));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const put = (t: Task) => setTasks((ts) => (ts?.some((x) => x.id === t.id) ? ts.map((x) => (x.id === t.id ? t : x)) : [...(ts ?? []), t]));

  const quickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = quick.trim();
    if (!title) return;
    setQuick("");
    const date = when === "none" ? null : startOfDay(when === "today" ? new Date() : addDays(new Date(), 1));
    try {
      const { task } = await api<{ task: Task }>("/tasks", {
        method: "POST",
        json: { title, startAt: date, allDay: true, ...(personFilter !== "all" && { personId: personFilter }) },
      });
      put(task);
      tasksChanged();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (error && !tasks) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{error}</p>;

  const spaceName = new Map(spaces.map((s) => [s.id, s.name]));
  const mine = (tasks ?? []).filter((t) => personFilter === "all" || t.personId === personFilter);
  const today = startOfDay(new Date());
  const day = (t: Task) => (t.startAt ? startOfDay(new Date(t.startAt)).getTime() : null);
  const open = mine.filter((t) => t.status !== "done");
  const groups: { title: string; items: Task[]; tone?: string }[] = [
    { title: "Overdue", items: open.filter((t) => t.kind === "task" && day(t) !== null && day(t)! < today.getTime()), tone: "text-rose-500" },
    { title: "Today", items: open.filter((t) => day(t) === today.getTime()) },
    { title: "Tomorrow", items: open.filter((t) => day(t) === addDays(today, 1).getTime()) },
    { title: "Next 7 days", items: open.filter((t) => day(t) !== null && day(t)! >= addDays(today, 2).getTime() && day(t)! < addDays(today, 8).getTime()) },
    { title: "Later", items: open.filter((t) => day(t) !== null && day(t)! >= addDays(today, 8).getTime()) },
    { title: "No date", items: open.filter((t) => day(t) === null) },
    {
      title: "Done this week",
      items: mine.filter((t) => t.status === "done").sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "")),
    },
  ];
  const sortInGroup = (a: Task, b: Task) =>
    (a.startAt ?? "").localeCompare(b.startAt ?? "") || ["high", "medium", "low"].indexOf(a.priority) - ["high", "medium", "low"].indexOf(b.priority);
  const todayCount = groups[0].items.length + groups[1].items.filter((t) => t.kind === "task").length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Plan</p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Tasks</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {tasks === null ? "Loading…" : todayCount ? `${todayCount} to do today${groups[0].items.length ? `, ${groups[0].items.length} overdue` : ""}.` : "Nothing due today."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/office/calendar" className="inline-flex items-center gap-2 rounded-md border border-border px-3.5 py-2.5 text-sm font-medium hover:bg-muted">
            <CalendarDays className="size-4" /> Calendar
          </Link>
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="size-4" /> New
          </button>
        </div>
      </div>

      {permission === "default" && !asked && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-[color-mix(in_oklab,var(--accent)_40%,var(--border))] bg-[color-mix(in_oklab,var(--accent)_8%,transparent)] px-4 py-3 text-sm">
          <BellRing className="size-4 shrink-0 text-accent" />
          <span className="min-w-0 flex-1">Turn on reminders to get a notification when something is due (while the Office is open).</span>
          <button
            type="button"
            onClick={async () => {
              await Notification.requestPermission();
              setAsked(true);
            }}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
          >
            Turn on
          </button>
        </div>
      )}

      {/* People filter */}
      <div className="mt-6 flex flex-wrap items-center gap-1.5">
        {[{ id: "all", name: "Everyone", color: "", isSelf: false } as Person & { id: string }, ...people].map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPersonFilter(p.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              personFilter === p.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {p.id !== "all" && <span className="size-2 rounded-full" style={{ background: personColor(p) }} />}
            {p.isSelf ? "Me" : p.name}
          </button>
        ))}
        <button type="button" onClick={() => setManaging(true)} title="People" className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
          <Users className="size-4" />
        </button>
      </div>

      {/* Quick add */}
      <form onSubmit={quickAdd} className="mt-4 flex flex-wrap gap-2 rounded-xl border border-border bg-card p-2 focus-within:border-accent">
        <input
          value={quick}
          onChange={(e) => setQuick(e.target.value)}
          placeholder="Add a task and press Enter"
          aria-label="Quick add a task"
          className="min-w-[10rem] flex-1 bg-transparent px-2 py-1.5 text-sm outline-none"
        />
        <div className="flex gap-1">
          {(["today", "tomorrow", "none"] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWhen(w)}
              aria-pressed={when === w}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {w === "today" ? "Today" : w === "tomorrow" ? "Tomorrow" : "No date"}
            </button>
          ))}
        </div>
      </form>

      {tasks === null ? (
        <div className="mt-6 space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-muted/60" />
          ))}
        </div>
      ) : mine.length === 0 ? (
        <div className="bg-spotlight mt-6 rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-xl border border-border bg-background text-accent">
            <ListChecks className="size-6" />
          </span>
          <p className="mt-5 text-lg font-semibold">A clear list</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Add what needs doing, for you or for the Chairman, with a time, priority and reminder.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {groups
            .filter((g) => g.items.length)
            .map((g) => (
              <section key={g.title} className="rounded-2xl border border-border bg-card p-2 sm:p-3">
                <h3 className={cn("flex items-center gap-2 px-3 pb-1 pt-2 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground", g.tone)}>
                  {g.title} <span className="nums font-medium opacity-70">{g.items.length}</span>
                </h3>
                <ul>
                  <AnimatePresence initial={false}>
                    {[...g.items].sort(g.title.startsWith("Done") ? () => 0 : sortInGroup).map((t) => (
                      <TaskRow
                        key={t.id}
                        task={t}
                        people={people}
                        spaceName={t.spaceId ? spaceName.get(t.spaceId) : undefined}
                        onOpen={() => setEditing(t)}
                        onChange={put}
                      />
                    ))}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
        </div>
      )}

      <TaskForm
        open={!!editing}
        onClose={() => setEditing(null)}
        task={editing && editing !== "new" ? editing : undefined}
        defaults={{ personId: personFilter !== "all" ? personFilter : undefined }}
        people={people}
        spaces={spaces}
        onSaved={put}
        onDeleted={(id) => setTasks((ts) => ts?.filter((t) => t.id !== id) ?? ts)}
        onPeopleChange={setPeople}
      />
      <PeopleManager open={managing} onClose={() => setManaging(false)} people={people} onChange={setPeople} />
    </div>
  );
}

/** Rename, recolour or remove the people tasks can be for. */
function PeopleManager({ open, onClose, people, onChange }: { open: boolean; onClose: () => void; people: Person[]; onChange: (p: Person[]) => void }) {
  const colors = ["amber", "violet", "blue", "emerald", "rose", "cyan", "orange", "slate"];
  const update = async (p: Person, patch: Partial<Person>) => {
    const { person } = await api<{ person: Person }>(`/people/${p.id}`, { method: "PATCH", json: patch });
    onChange(people.map((x) => (x.id === p.id ? person : x)));
  };
  const remove = async (p: Person) => {
    if (!window.confirm(`Remove ${p.name}? Their tasks stay, without a name.`)) return;
    await api(`/people/${p.id}`, { method: "DELETE" });
    onChange(people.filter((x) => x.id !== p.id));
  };
  const add = async () => {
    const name = window.prompt("Name");
    if (!name?.trim()) return;
    const { person } = await api<{ person: Person }>("/people", { method: "POST", json: { name, color: colors[people.length % colors.length] } });
    onChange([...people, person]);
  };
  return (
    <Modal open={open} onClose={onClose} title="People">
      <p className="-mt-2 mb-4 text-sm text-muted-foreground">Who your tasks can be for. Each person has a colour on the calendar.</p>
      <ul className="space-y-2">
        {people.map((p) => (
          <li key={p.id} className="flex items-center gap-2 rounded-xl border border-border bg-background p-2">
            <input
              defaultValue={p.name}
              onBlur={(e) => e.target.value.trim() && e.target.value !== p.name && void update(p, { name: e.target.value.trim() })}
              aria-label="Name"
              className="min-w-0 flex-1 bg-transparent px-2 py-1 text-sm outline-none"
            />
            <div className="flex gap-1">
              {colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => void update(p, { color: c })}
                  aria-label={c}
                  className={cn("size-5 rounded-full ring-offset-2 ring-offset-background", p.color === c && "ring-2 ring-foreground/60")}
                  style={{ background: personColor({ ...p, color: c }) }}
                />
              ))}
            </div>
            {!p.isSelf && (
              <button type="button" onClick={() => void remove(p)} className="rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-destructive">
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      <button type="button" onClick={add} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline">
        <Plus className="size-4" /> Add someone
      </button>
    </Modal>
  );
}
