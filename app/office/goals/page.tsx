"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, Check, Flag, Link2, ListChecks, Plus, Target, Trash2, Trophy, X } from "lucide-react";
import { api } from "@/lib/api";
import { defaultYear, priorityMeta, type Goal } from "@/lib/goals";
import { kinds, type Resource } from "@/lib/library";
import type { Space } from "@/lib/spaces";
import { dateInput, fromInputs, tasksChanged, type Task } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import { FormActions, Modal, fieldClass } from "@/components/office/modal";
import { ProgressRing } from "@/components/office/progress-ring";
import { useOpenParam } from "@/lib/use-open-param";
import { useSearchParams } from "next/navigation";

export default function GoalsPage() {
  const wantedYear = Number(useSearchParams().get("year")) || null;
  const [year, setYear] = React.useState(() => wantedYear ?? defaultYear());
  const [goals, setGoals] = React.useState<Goal[] | null>(null);
  const [years, setYears] = React.useState<number[]>([]);
  const [spaces, setSpaces] = React.useState<Space[]>([]);
  const [error, setError] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [showDropped, setShowDropped] = React.useState(false);
  useOpenParam(goals, (id) => {
    if (goals?.some((g) => g.id === id)) {
      setOpenId(id);
      return true;
    }
    if (wantedYear && wantedYear !== year) setYear(wantedYear);
    return false;
  });

  React.useEffect(() => {
    api<{ goals: Goal[]; years: number[] }>(`/goals?year=${year}`)
      .then((r) => {
        setGoals(r.goals);
        setYears(r.years);
      })
      .catch((e: Error) => setError(e.message));
  }, [year]);
  React.useEffect(() => {
    api<{ spaces: Space[] }>("/spaces").then((r) => setSpaces(r.spaces), () => {});
  }, []);

  const put = (g: Goal) => setGoals((gs) => (gs?.some((x) => x.id === g.id) ? gs.map((x) => (x.id === g.id ? g : x)) : [...(gs ?? []), g]).filter((x) => x.year === year));

  if (error && !goals) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{error}</p>;

  const now = new Date().getFullYear();
  const tabs = [...new Set([now, now + 1, ...years])].sort();
  const all = goals ?? [];
  const live = all.filter((g) => g.status !== "dropped");
  const achieved = all.filter((g) => g.status === "achieved").length;
  const avg = live.length ? live.reduce((n, g) => n + g.progress, 0) / live.length : 0;
  const spaceName = new Map(spaces.map((s) => [s.id, s.name]));
  const open = all.find((g) => g.id === openId);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Plan</p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Goals for {year}</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Your priorities for the year, with progress that fills in as the work gets done.</p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Plus className="size-4" /> New goal
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-1">
        {tabs.map((y) => (
          <button
            key={y}
            type="button"
            onClick={() => setYear(y)}
            className={cn("relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors", year === y ? "text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
          >
            {year === y && <motion.span layoutId="goal-year" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="nums relative">{y}</span>
          </button>
        ))}
      </div>

      {goals === null ? (
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-muted/60" />
          ))}
        </div>
      ) : all.length === 0 ? (
        <div className="bg-spotlight mt-6 rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-xl border border-border bg-background text-accent">
            <Target className="size-6" />
          </span>
          <p className="mt-5 text-lg font-semibold">Set your {year} goals</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Add the few things that matter most this year. Break each into milestones and link tasks and courses, and the progress fills in by itself.
          </p>
          <button type="button" onClick={() => setCreating(true)} className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90">
            <Plus className="size-4" /> Add your first goal
          </button>
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-5 rounded-2xl border border-border bg-card p-5">
            <ProgressRing value={avg} size={72} stroke={7} />
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Overall progress</p>
              <p className="mt-0.5 text-lg font-semibold">
                {live.length} {live.length === 1 ? "goal" : "goals"} · {achieved} achieved
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            {(["high", "medium", "low"] as const).map((p) => {
              const list = all.filter((g) => g.priority === p && (showDropped || g.status !== "dropped"));
              return (
                <section key={p} className="min-w-0">
                  <h3 className="flex items-center gap-2 px-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    <span className="size-2 rounded-full" style={{ background: priorityMeta[p].color }} />
                    {priorityMeta[p].label} <span className="nums opacity-70">{list.length}</span>
                  </h3>
                  <ul className="mt-3 space-y-3">
                    <AnimatePresence initial={false}>
                      {list.map((g, i) => (
                        <GoalCard key={g.id} g={g} i={i} spaceName={g.spaceId ? spaceName.get(g.spaceId) : undefined} onOpen={() => setOpenId(g.id)} />
                      ))}
                    </AnimatePresence>
                    {!list.length && <li className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">None</li>}
                  </ul>
                </section>
              );
            })}
          </div>
          {all.some((g) => g.status === "dropped") && (
            <button type="button" onClick={() => setShowDropped((s) => !s)} className="mt-5 text-sm text-muted-foreground hover:text-foreground">
              {showDropped ? "Hide" : "Show"} dropped goals
            </button>
          )}
        </>
      )}

      <NewGoal
        open={creating}
        year={year}
        spaces={spaces}
        onClose={() => setCreating(false)}
        onCreated={(g) => {
          put(g);
          setOpenId(g.id);
        }}
      />
      <Modal open={!!open} onClose={() => setOpenId(null)} title={open?.title ?? "Goal"} wide>
        {open && (
          <GoalDetail
            key={open.id}
            goal={open}
            spaces={spaces}
            onChange={put}
            onDeleted={() => {
              setGoals((gs) => gs?.filter((g) => g.id !== open.id) ?? gs);
              setOpenId(null);
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function GoalCard({ g, i, spaceName, onOpen }: { g: Goal; i: number; spaceName?: string; onOpen: () => void }) {
  const doneMs = g.milestones.filter((m) => m.done).length;
  const achieved = g.status === "achieved";
  return (
    <motion.li layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ delay: i * 0.03 }}>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "group relative w-full overflow-hidden rounded-2xl border border-border bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg",
          achieved && "border-[color-mix(in_oklab,#10b981_45%,var(--border))]",
          g.status === "dropped" && "opacity-55"
        )}
      >
        {achieved && <span aria-hidden className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-emerald-500/15 blur-2xl" />}
        <div className="relative flex items-start gap-3">
          <ProgressRing value={g.progress} size={48} stroke={5} color={achieved ? "#10b981" : "var(--accent)"} />
          <div className="min-w-0 flex-1">
            <p className={cn("font-semibold leading-snug", g.status === "dropped" && "line-through")}>{g.title}</p>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {achieved && (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-500">
                  <Trophy className="size-3" /> Achieved
                </span>
              )}
              {spaceName && <span>{spaceName}</span>}
              {g.milestones.length > 0 && (
                <span className="nums">
                  {doneMs}/{g.milestones.length} milestones
                </span>
              )}
              {g.tasks.length > 0 && <span className="nums">{g.tasks.length} tasks</span>}
              {g.targetDate && <span>by {new Date(g.targetDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>}
            </p>
          </div>
        </div>
      </button>
    </motion.li>
  );
}

function NewGoal({ open, year, spaces, onClose, onCreated }: { open: boolean; year: number; spaces: Space[]; onClose: () => void; onCreated: (g: Goal) => void }) {
  return (
    <Modal open={open} onClose={onClose} title={`New goal for ${year}`}>
      {open && <NewGoalFields year={year} spaces={spaces} onClose={onClose} onCreated={onCreated} />}
    </Modal>
  );
}

function NewGoalFields({ year, spaces, onClose, onCreated }: { year: number; spaces: Space[]; onClose: () => void; onCreated: (g: Goal) => void }) {
  const [title, setTitle] = React.useState("");
  const [priority, setPriority] = React.useState<Goal["priority"]>("high");
  const [spaceId, setSpaceId] = React.useState("");
  const [target, setTarget] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { goal } = await api<{ goal: Goal }>("/goals", {
        method: "POST",
        json: { title, year, priority, spaceId: spaceId || null, targetDate: target ? fromInputs(target, "23:59") : null },
      });
      onClose();
      onCreated(goal);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} placeholder="e.g. Launch Franklyn Group's first product" className={cn(fieldClass, "text-base font-medium")} />
      <PriorityPicker value={priority} onChange={setPriority} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Space</span>
          <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)} className={fieldClass}>
            <option value="">No space</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Target date (optional)</span>
          <input type="date" value={target} onChange={(e) => setTarget(e.target.value)} className={fieldClass} />
        </label>
      </div>
      <FormActions busy={busy} label="Create goal" onCancel={onClose} error={error} />
    </form>
  );
}

function PriorityPicker({ value, onChange }: { value: Goal["priority"]; onChange: (p: Goal["priority"]) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {(["high", "medium", "low"] as const).map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          aria-pressed={value === p}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-sm capitalize text-muted-foreground transition-colors hover:text-foreground aria-pressed:border-accent aria-pressed:bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] aria-pressed:text-foreground"
        >
          <span className="size-2 rounded-full" style={{ background: priorityMeta[p].color }} /> {p}
        </button>
      ))}
    </div>
  );
}

/** Everything about one goal. Changes save straight away. */
function GoalDetail({ goal: g, spaces, onChange, onDeleted }: { goal: Goal; spaces: Space[]; onChange: (g: Goal) => void; onDeleted: () => void }) {
  const [milestone, setMilestone] = React.useState("");
  const [newTask, setNewTask] = React.useState("");
  const [openTasks, setOpenTasks] = React.useState<Task[]>([]);
  const [library, setLibrary] = React.useState<Resource[]>([]);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    api<{ tasks: Task[] }>("/tasks").then((r) => setOpenTasks(r.tasks.filter((t) => t.status !== "done" && t.kind === "task")), () => {});
    api<{ resources: Resource[] }>("/resources").then((r) => setLibrary(r.resources), () => {});
  }, []);

  const run = async (p: Promise<{ goal: Goal }>) => {
    setError("");
    try {
      onChange((await p).goal);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };
  const patch = (json: object) => run(api<{ goal: Goal }>(`/goals/${g.id}`, { method: "PATCH", json }));
  const refresh = () => run(api<{ goal: Goal }>(`/goals/${g.id}`));

  const linkTask = async (taskId: string | null, unlinkId?: string) => {
    await api(`/tasks/${taskId ?? unlinkId}`, { method: "PATCH", json: { goalId: taskId ? g.id : null } });
    tasksChanged();
    await refresh();
  };
  const linkResource = async (id: string, on: boolean) => {
    await api(`/resources/${id}`, { method: "PATCH", json: { goalId: on ? g.id : null } });
    await refresh();
  };

  const remove = async () => {
    if (!window.confirm(`Delete the goal "${g.title}"? Linked tasks and courses stay.`)) return;
    await api(`/goals/${g.id}`, { method: "DELETE" });
    onDeleted();
  };

  const section = "text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground";
  const achieved = g.status === "achieved";

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="flex flex-wrap items-center gap-5 rounded-xl border border-border bg-background p-4">
        <ProgressRing value={g.progress} size={76} stroke={7} color={achieved ? "#10b981" : "var(--accent)"} />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">
            {achieved ? "Achieved" : g.manual ? "Set by hand: add milestones or link tasks to track it automatically" : "Worked out from milestones, tasks and learning"}
          </p>
          {g.manual && !achieved && (
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              defaultValue={g.progress}
              onPointerUp={(e) => void patch({ progress: +(e.target as HTMLInputElement).value })}
              onKeyUp={(e) => void patch({ progress: +(e.target as HTMLInputElement).value })}
              aria-label="Progress"
              className="mt-2 w-full accent-[var(--accent)]"
            />
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(["active", "achieved", "dropped"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void patch({ status: s })}
                aria-pressed={g.status === s}
                className="rounded-full border border-border px-3 py-1 text-xs font-medium capitalize text-muted-foreground transition-colors hover:text-foreground aria-pressed:border-accent aria-pressed:bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] aria-pressed:text-foreground"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Goal</span>
          <input defaultValue={g.title} onBlur={(e) => e.target.value.trim() && e.target.value !== g.title && void patch({ title: e.target.value })} maxLength={200} className={cn(fieldClass, "font-medium")} />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Why it matters / how you&apos;ll know it&apos;s done</span>
          <textarea defaultValue={g.description ?? ""} onBlur={(e) => e.target.value !== (g.description ?? "") && void patch({ description: e.target.value })} rows={2} className={cn(fieldClass, "resize-y")} />
        </label>
        <div className="sm:col-span-2">
          <PriorityPicker value={g.priority} onChange={(p) => void patch({ priority: p })} />
        </div>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Space</span>
          <select value={g.spaceId ?? ""} onChange={(e) => void patch({ spaceId: e.target.value || null })} className={fieldClass}>
            <option value="">No space</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <CalendarDays className="size-3" /> Target date
          </span>
          <input
            type="date"
            defaultValue={g.targetDate ? dateInput(new Date(g.targetDate)) : ""}
            onChange={(e) => void patch({ targetDate: e.target.value ? fromInputs(e.target.value, "23:59") : null })}
            className={fieldClass}
          />
        </label>
      </div>

      {/* Milestones */}
      <section>
        <h4 className={cn(section, "flex items-center gap-1.5")}>
          <Flag className="size-3" /> Milestones
        </h4>
        <ul className="mt-2 space-y-1">
          {g.milestones.map((m) => (
            <li key={m.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted/50">
              <button
                type="button"
                onClick={() => {
                  // Tick at once; the saved goal (with its new progress) replaces it a moment later.
                  onChange({ ...g, milestones: g.milestones.map((x) => (x.id === m.id ? { ...x, done: !m.done } : x)) });
                  void run(api(`/milestones/${m.id}`, { method: "PATCH", json: { done: !m.done } })).then((ok) => ok || refresh());
                }}
                aria-label={m.done ? "Mark not done" : "Mark done"}
                className={cn("flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors", m.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-border hover:border-emerald-500")}
              >
                {m.done && <Check className="size-3" strokeWidth={3} />}
              </button>
              <span className={cn("min-w-0 flex-1 text-sm", m.done && "text-muted-foreground line-through")}>{m.title}</span>
              <button type="button" onClick={() => void run(api(`/milestones/${m.id}`, { method: "DELETE" }))} aria-label="Remove milestone" className="rounded p-1 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100 focus:opacity-100">
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!milestone.trim()) return;
            void run(api(`/goals/${g.id}/milestones`, { method: "POST", json: { title: milestone } }));
            setMilestone("");
          }}
          className="mt-2"
        >
          <input value={milestone} onChange={(e) => setMilestone(e.target.value)} placeholder="Add a milestone and press Enter" maxLength={200} className={fieldClass} />
        </form>
      </section>

      {/* Tasks */}
      <section>
        <h4 className={cn(section, "flex items-center gap-1.5")}>
          <ListChecks className="size-3" /> Linked tasks
        </h4>
        <ul className="mt-2 space-y-1">
          {g.tasks.map((t) => (
            <li key={t.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted/50">
              <span className={cn("flex size-4 shrink-0 items-center justify-center rounded-full border-2", t.status === "done" ? "border-emerald-500 bg-emerald-500 text-white" : "border-border")}>
                {t.status === "done" && <Check className="size-2.5" strokeWidth={3} />}
              </span>
              <span className={cn("min-w-0 flex-1 truncate text-sm", t.status === "done" && "text-muted-foreground line-through")}>
                {t.title}
                {t.repeat !== "none" && <span className="ml-1.5 text-xs text-muted-foreground">(repeating, not counted)</span>}
              </span>
              <button type="button" onClick={() => void linkTask(null, t.id)} title="Unlink" className="rounded p-1 text-muted-foreground opacity-0 hover:text-foreground group-hover:opacity-100 focus:opacity-100">
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newTask.trim()) return;
              await api("/tasks", { method: "POST", json: { title: newTask, goalId: g.id, spaceId: g.spaceId } });
              setNewTask("");
              tasksChanged();
              await refresh();
            }}
          >
            <input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="New task for this goal…" maxLength={300} className={fieldClass} />
          </form>
          <select value="" onChange={(e) => e.target.value && void linkTask(e.target.value)} className={fieldClass} aria-label="Link an existing task">
            <option value="">Link an existing task…</option>
            {openTasks
              .filter((t) => !g.tasks.some((x) => x.id === t.id))
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
          </select>
        </div>
      </section>

      {/* Learning */}
      <section>
        <h4 className={cn(section, "flex items-center gap-1.5")}>
          <Link2 className="size-3" /> Linked learning
        </h4>
        <ul className="mt-2 space-y-1">
          {g.resources.map((r) => {
            const { Icon } = kinds[r.kind];
            return (
              <li key={r.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted/50">
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate text-sm">{r.title}</span>
                <span className="nums text-xs text-muted-foreground">{r.status === "done" ? 100 : r.progress}%</span>
                <button type="button" onClick={() => void linkResource(r.id, false)} title="Unlink" className="rounded p-1 text-muted-foreground opacity-0 hover:text-foreground group-hover:opacity-100 focus:opacity-100">
                  <X className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
        <select value="" onChange={(e) => e.target.value && void linkResource(e.target.value, true)} className={cn(fieldClass, "mt-2")} aria-label="Link a course, book or resource">
          <option value="">Link a course, book or resource from your library…</option>
          {library
            .filter((r) => !g.resources.some((x) => x.id === r.id))
            .map((r) => (
              <option key={r.id} value={r.id}>
                {kinds[r.kind].label}: {r.title}
              </option>
            ))}
        </select>
      </section>

      {error && <p className="text-sm text-destructive">{error}</p>}
      <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-destructive">
        <Trash2 className="size-4" /> Delete goal
      </button>
    </div>
  );
}
