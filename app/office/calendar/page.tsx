"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, Plus, Repeat } from "lucide-react";
import { api } from "@/lib/api";
import {
  addDays,
  fmtDay,
  fmtTime,
  isOverdue,
  occurrences,
  personColor,
  sameDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
  tasksChanged,
  timeInput,
  type Occurrence,
  type Person,
  type Task,
} from "@/lib/tasks";
import { cn } from "@/lib/utils";
import { TaskForm, type TaskDefaults } from "@/components/office/task-form";
import { toggleDone } from "@/components/office/task-row";
import { usePlanner } from "@/components/office/use-planner";

type View = "month" | "week" | "day" | "agenda";
const HOUR = 48; // px per hour in the week and day views
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function range(view: View, cursor: Date) {
  if (view === "month") {
    const from = startOfWeek(startOfMonth(cursor));
    return { from, to: addDays(from, 42) };
  }
  if (view === "week") {
    const from = startOfWeek(cursor);
    return { from, to: addDays(from, 7) };
  }
  if (view === "day") return { from: startOfDay(cursor), to: addDays(startOfDay(cursor), 1) };
  return { from: startOfDay(cursor), to: addDays(startOfDay(cursor), 30) };
}

function title(view: View, cursor: Date) {
  if (view === "month") return cursor.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  if (view === "day") return fmtDay(cursor, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const { from, to } = range(view, cursor);
  const last = addDays(to, -1);
  return `${fmtDay(from, { day: "numeric", month: "short" })} – ${fmtDay(last, { day: "numeric", month: "short", year: "numeric" })}`;
}

export default function CalendarPage() {
  const { people, setPeople, spaces } = usePlanner();
  const [view, setView] = React.useState<View>("month");
  const [cursor, setCursor] = React.useState(() => startOfDay(new Date()));
  const [tasks, setTasks] = React.useState<Task[] | null>(null);
  const [personFilter, setPersonFilter] = React.useState("all");
  const [form, setForm] = React.useState<{ task?: Task; defaults?: TaskDefaults } | null>(null);
  const [error, setError] = React.useState("");
  const draggedRef = React.useRef<Occurrence | null>(null);

  const { from, to } = range(view, cursor);
  const fromIso = from.toISOString();
  const toIso = to.toISOString();

  // Bumped to refetch (e.g. after a failed drag).
  const [version, setVersion] = React.useState(0);
  const load = () => setVersion((v) => v + 1);

  React.useEffect(() => {
    const fetchRange = () =>
      api<{ tasks: Task[] }>(`/tasks?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}`)
        .then((r) => setTasks(r.tasks))
        .catch((e: Error) => setError(e.message));
    void fetchRange();
    window.addEventListener("office:tasks-changed", fetchRange);
    return () => window.removeEventListener("office:tasks-changed", fetchRange);
  }, [fromIso, toIso, version]);

  const items = occurrences(tasks ?? [], from, to).filter((o) => personFilter === "all" || o.task.personId === personFilter);
  const byPerson = new Map(people.map((p) => [p.id, p]));

  const step = (dir: 1 | -1) =>
    setCursor((c) =>
      view === "month" ? new Date(c.getFullYear(), c.getMonth() + dir, 1) : addDays(c, dir * (view === "week" ? 7 : view === "day" ? 1 : 30))
    );

  const put = (t: Task) => setTasks((ts) => (ts?.some((x) => x.id === t.id) ? ts.map((x) => (x.id === t.id ? t : x)) : [...(ts ?? []), t]));

  /** Moves an item to a new start, keeping its length. */
  const move = async (o: Occurrence, start: Date, allDay: boolean) => {
    const length = o.end ? o.end.getTime() - o.start.getTime() : null;
    const json = {
      startAt: start,
      allDay,
      endAt: length !== null ? new Date(start.getTime() + length) : o.task.kind === "event" && allDay ? new Date(start.getTime() + 86340000) : null,
    };
    put({ ...o.task, startAt: start.toISOString(), allDay, endAt: json.endAt?.toISOString() ?? null });
    try {
      put((await api<{ task: Task }>(`/tasks/${o.task.id}`, { method: "PATCH", json })).task);
      tasksChanged();
    } catch (e) {
      setError((e as Error).message);
      load();
    }
  };

  const dropOnDay = (day: Date) => {
    const o = draggedRef.current;
    draggedRef.current = null;
    if (!o || o.ghost) return;
    const start = o.task.allDay ? startOfDay(day) : new Date(day.getFullYear(), day.getMonth(), day.getDate(), o.start.getHours(), o.start.getMinutes());
    if (start.getTime() !== o.start.getTime()) void move(o, start, o.task.allDay);
  };

  const openNew = (defaults: TaskDefaults) => setForm({ defaults: { ...defaults, personId: personFilter !== "all" ? personFilter : undefined } });
  const openItem = (o: Occurrence) => setForm({ task: o.task });

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => step(-1)} aria-label="Previous" className="rounded-md border border-border p-2 hover:bg-muted">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" onClick={() => setCursor(startOfDay(new Date()))} className="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted">
            Today
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Next" className="rounded-md border border-border p-2 hover:bg-muted">
            <ChevronRight className="size-4" />
          </button>
        </div>
        <h2 className="mr-auto min-w-0 px-1 font-display text-xl font-semibold sm:text-2xl">{title(view, cursor)}</h2>
        <select
          value={personFilter}
          onChange={(e) => setPersonFilter(e.target.value)}
          aria-label="Show tasks for"
          className="rounded-md border border-border bg-card px-2.5 py-2 text-sm"
        >
          <option value="all">Everyone</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.isSelf ? "Me" : p.name}
            </option>
          ))}
        </select>
        <div className="flex rounded-lg bg-muted p-1">
          {(["month", "week", "day", "agenda"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={cn(
                "relative rounded-md px-2.5 py-1 text-sm font-medium capitalize transition-colors",
                view === v ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {view === v && <motion.span layoutId="cal-view" className="absolute inset-0 rounded-md bg-card shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span className="relative">{v}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => openNew({ date: view === "month" || view === "agenda" ? (sameDay(cursor, new Date()) ? new Date() : cursor) : cursor })}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <Plus className="size-4" /> New
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${view}:${fromIso}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="mt-4"
        >
          {view === "month" && (
            <MonthView
              cursor={cursor}
              from={from}
              items={items}
              people={byPerson}
              loading={tasks === null}
              onDay={(d) => openNew({ date: d })}
              onMore={(d) => {
                setCursor(d);
                setView("day");
              }}
              onItem={openItem}
              draggedRef={draggedRef}
              onDrop={dropOnDay}
            />
          )}
          {(view === "week" || view === "day") && (
            <TimeGrid
              days={Array.from({ length: view === "week" ? 7 : 1 }, (_, i) => addDays(from, i))}
              items={items}
              people={byPerson}
              onSlot={(d, time) => openNew({ date: d, time })}
              onDay={(d) => openNew({ date: d })}
              onItem={openItem}
              draggedRef={draggedRef}
              onMove={move}
              onDropDay={dropOnDay}
            />
          )}
          {view === "agenda" && <Agenda from={from} items={items} people={byPerson} onItem={openItem} onChange={put} loading={tasks === null} />}
        </motion.div>
      </AnimatePresence>

      <TaskForm
        open={!!form}
        onClose={() => setForm(null)}
        task={form?.task}
        defaults={form?.defaults}
        people={people}
        spaces={spaces}
        onSaved={put}
        onDeleted={(id) => setTasks((ts) => ts?.filter((t) => t.id !== id) ?? ts)}
        onPeopleChange={setPeople}
      />
    </div>
  );
}

/** A coloured chip for one item. Drag it to another day or time. */
function Pill({
  o,
  person,
  onClick,
  draggedRef,
  compact,
}: {
  o: Occurrence;
  person?: Person;
  onClick: () => void;
  draggedRef: React.RefObject<Occurrence | null>;
  compact?: boolean;
}) {
  const done = o.task.status === "done";
  const overdue = isOverdue(o);
  return (
    <button
      type="button"
      draggable={!o.ghost}
      onDragStart={(e) => {
        draggedRef.current = o;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", o.task.id);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title={`${o.task.title}${o.task.allDay ? "" : ` · ${fmtTime(o.start)}`}`}
      style={{ "--c": personColor(person) } as React.CSSProperties}
      className={cn(
        "flex w-full min-w-0 items-center gap-1 rounded-md border-l-[3px] border-[var(--c)] bg-[color-mix(in_oklab,var(--c)_16%,transparent)] px-1.5 py-0.5 text-left text-xs transition-colors hover:bg-[color-mix(in_oklab,var(--c)_26%,transparent)]",
        done && "opacity-55",
        overdue && "ring-1 ring-rose-500/70",
        !o.ghost && "cursor-grab active:cursor-grabbing"
      )}
    >
      {done && <Check className="size-3 shrink-0" />}
      {!compact && !o.task.allDay && <span className="nums shrink-0 text-muted-foreground">{fmtTime(o.start)}</span>}
      <span className={cn("truncate", done && "line-through")}>{o.task.title}</span>
      {o.task.repeat !== "none" && <Repeat className="size-2.5 shrink-0 opacity-60" />}
    </button>
  );
}

function MonthView({
  cursor,
  from,
  items,
  people,
  loading,
  onDay,
  onMore,
  onItem,
  draggedRef,
  onDrop,
}: {
  cursor: Date;
  from: Date;
  items: Occurrence[];
  people: Map<string, Person>;
  loading: boolean;
  onDay: (d: Date) => void;
  onMore: (d: Date) => void;
  onItem: (o: Occurrence) => void;
  draggedRef: React.RefObject<Occurrence | null>;
  onDrop: (d: Date) => void;
}) {
  const today = new Date();
  const [over, setOver] = React.useState<number | null>(null);
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-card", loading && "opacity-60")}>
      <div className="grid grid-cols-7 border-b border-border">
        {WEEKDAYS.map((d) => (
          <div key={d} className="px-2 py-2 text-center text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {Array.from({ length: 42 }, (_, i) => {
          const day = addDays(from, i);
          const dayItems = items.filter((o) => sameDay(o.start, day) || (o.end && o.start < day && o.end > day));
          const inMonth = day.getMonth() === cursor.getMonth();
          const isToday = sameDay(day, today);
          return (
            <div
              key={i}
              role="button"
              tabIndex={0}
              aria-label={`Add to ${fmtDay(day, { weekday: "long", day: "numeric", month: "long" })}`}
              onClick={() => onDay(day)}
              onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && onDay(day)}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(i);
              }}
              onDragLeave={() => setOver((x) => (x === i ? null : x))}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                onDrop(day);
              }}
              className={cn(
                "group relative min-h-[4.5rem] cursor-pointer border-b border-r border-border p-1 transition-colors hover:bg-muted/40 sm:min-h-[7.5rem] sm:p-1.5 [&:nth-child(7n)]:border-r-0",
                !inMonth && "bg-muted/20",
                over === i && "bg-[color-mix(in_oklab,var(--accent)_12%,transparent)]"
              )}
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "nums flex size-6 items-center justify-center rounded-full text-xs",
                    isToday ? "bg-accent font-semibold text-accent-foreground" : inMonth ? "text-foreground" : "text-muted-foreground/60"
                  )}
                >
                  {day.getDate()}
                </span>
                <Plus className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
              {/* Phones: coloured dots. Larger screens: chips. */}
              <div className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                {dayItems.slice(0, 4).map((o) => (
                  <span key={o.key} className="size-1.5 rounded-full" style={{ background: personColor(people.get(o.task.personId ?? "")) }} />
                ))}
              </div>
              <div className="mt-1 hidden space-y-0.5 sm:block">
                {dayItems.slice(0, 3).map((o) => (
                  <Pill key={o.key} o={o} person={people.get(o.task.personId ?? "")} onClick={() => onItem(o)} draggedRef={draggedRef} />
                ))}
                {dayItems.length > 3 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMore(day);
                    }}
                    className="px-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    +{dayItems.length - 3} more
                  </button>
                )}
              </div>
              {dayItems.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMore(day);
                  }}
                  aria-label={`Open ${fmtDay(day)}`}
                  className="absolute inset-0 sm:hidden"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Week and day views: a time grid with an all-day row. */
function TimeGrid({
  days,
  items,
  people,
  onSlot,
  onDay,
  onItem,
  draggedRef,
  onMove,
  onDropDay,
}: {
  days: Date[];
  items: Occurrence[];
  people: Map<string, Person>;
  onSlot: (d: Date, time: string) => void;
  onDay: (d: Date) => void;
  onItem: (o: Occurrence) => void;
  draggedRef: React.RefObject<Occurrence | null>;
  onMove: (o: Occurrence, start: Date, allDay: boolean) => void;
  onDropDay: (d: Date) => void;
}) {
  const scroller = React.useRef<HTMLDivElement>(null);
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 7 * HOUR;
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const minutesAt = (e: React.MouseEvent | React.DragEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return Math.max(0, Math.min(24 * 60 - 15, Math.round((((e.clientY - rect.top) / HOUR) * 60) / 15) * 15));
  };
  const cols = `3.25rem repeat(${days.length}, minmax(0, 1fr))`;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      {/* Day headers + all-day row */}
      <div className="grid border-b border-border" style={{ gridTemplateColumns: cols }}>
        <div />
        {days.map((d) => (
          <div key={d.toISOString()} className="border-l border-border px-1 py-2 text-center">
            <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">{fmtDay(d, { weekday: "short" })}</p>
            <p className={cn("nums mx-auto mt-0.5 flex size-7 items-center justify-center rounded-full text-sm", sameDay(d, now) && "bg-accent font-semibold text-accent-foreground")}>
              {d.getDate()}
            </p>
          </div>
        ))}
        <div className="flex items-start justify-end px-1.5 pt-1.5 text-[0.65rem] text-muted-foreground">all day</div>
        {days.map((d) => (
          <div
            key={d.toISOString()}
            onClick={() => onDay(d)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const o = draggedRef.current;
              draggedRef.current = null;
              if (o && !o.ghost) onMove(o, startOfDay(d), true);
              else onDropDay(d);
            }}
            className="min-h-9 cursor-pointer space-y-0.5 border-l border-t border-border p-1 hover:bg-muted/40"
          >
            {items
              .filter((o) => o.task.allDay && (sameDay(o.start, d) || (o.end && o.start < d && o.end > d)))
              .map((o) => (
                <Pill key={o.key} o={o} person={people.get(o.task.personId ?? "")} onClick={() => onItem(o)} draggedRef={draggedRef} compact />
              ))}
          </div>
        ))}
      </div>

      {/* Hours */}
      <div ref={scroller} className="max-h-[65vh] overflow-y-auto">
        <div className="relative grid" style={{ gridTemplateColumns: cols, height: 24 * HOUR }}>
          <div className="relative">
            {Array.from({ length: 24 }, (_, h) => (
              <span key={h} className="nums absolute right-1.5 -translate-y-1/2 text-[0.65rem] text-muted-foreground" style={{ top: h * HOUR }}>
                {h === 0 ? "" : `${String(h).padStart(2, "0")}:00`}
              </span>
            ))}
          </div>
          {days.map((d) => {
            const timed = layout(items.filter((o) => !o.task.allDay && sameDay(o.start, d)));
            return (
              <div
                key={d.toISOString()}
                className="relative cursor-pointer border-l border-border"
                style={{ backgroundImage: `repeating-linear-gradient(to bottom, var(--border) 0 1px, transparent 1px ${HOUR}px)` }}
                onClick={(e) => {
                  const m = Math.floor(minutesAt(e) / 30) * 30;
                  onSlot(d, timeInput(new Date(2000, 0, 1, 0, m)));
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const o = draggedRef.current;
                  draggedRef.current = null;
                  if (!o || o.ghost) return;
                  const m = minutesAt(e);
                  onMove(o, new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m), false);
                }}
              >
                {sameDay(d, now) && (
                  <span className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-rose-500" style={{ top: ((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR }}>
                    <span className="absolute -left-1 -top-1 size-2.5 rounded-full bg-rose-500" />
                  </span>
                )}
                {timed.map(({ o, lane, lanes }) => {
                  const startMin = o.start.getHours() * 60 + o.start.getMinutes();
                  const endMin = o.end && sameDay(o.end, d) ? o.end.getHours() * 60 + o.end.getMinutes() : o.end ? 24 * 60 : startMin + 30;
                  const person = people.get(o.task.personId ?? "");
                  const done = o.task.status === "done";
                  return (
                    <button
                      key={o.key}
                      type="button"
                      draggable={!o.ghost}
                      onDragStart={(e) => {
                        draggedRef.current = o;
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", o.task.id);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onItem(o);
                      }}
                      style={
                        {
                          "--c": personColor(person),
                          top: (startMin / 60) * HOUR + 1,
                          height: Math.max(20, ((endMin - startMin) / 60) * HOUR - 2),
                          left: `calc(${(lane / lanes) * 100}% + 2px)`,
                          width: `calc(${100 / lanes}% - 4px)`,
                        } as React.CSSProperties
                      }
                      className={cn(
                        "absolute overflow-hidden rounded-md border-l-[3px] border-[var(--c)] bg-[color-mix(in_oklab,var(--c)_30%,var(--card))] px-1.5 py-0.5 text-left text-xs shadow-sm transition-shadow hover:shadow-md",
                        done && "opacity-55",
                        isOverdue(o) && "ring-1 ring-rose-500/70",
                        !o.ghost && "cursor-grab active:cursor-grabbing"
                      )}
                    >
                      <span className={cn("block truncate font-medium", done && "line-through")}>{o.task.title}</span>
                      <span className="nums block truncate text-[0.65rem] text-muted-foreground">
                        {fmtTime(o.start)}
                        {o.end && ` – ${fmtTime(o.end)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Side-by-side lanes for items that overlap in time. */
function layout(list: Occurrence[]) {
  const sorted = [...list].sort((a, b) => a.start.getTime() - b.start.getTime());
  const endOf = (o: Occurrence) => (o.end ?? new Date(o.start.getTime() + 30 * 60000)).getTime();
  const placed: { o: Occurrence; lane: number; lanes: number }[] = [];
  let cluster: typeof placed = [];
  let clusterEnd = 0;
  const laneEnds: number[] = [];
  const close = () => {
    const lanes = Math.max(1, ...cluster.map((c) => c.lane + 1));
    for (const c of cluster) c.lanes = lanes;
    cluster = [];
    laneEnds.length = 0;
  };
  for (const o of sorted) {
    if (cluster.length && o.start.getTime() >= clusterEnd) close();
    let lane = laneEnds.findIndex((end) => end <= o.start.getTime());
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = endOf(o);
    const p = { o, lane, lanes: 1 };
    cluster.push(p);
    placed.push(p);
    clusterEnd = Math.max(clusterEnd, endOf(o));
  }
  close();
  return placed;
}

function Agenda({
  from,
  items,
  people,
  onItem,
  onChange,
  loading,
}: {
  from: Date;
  items: Occurrence[];
  people: Map<string, Person>;
  onItem: (o: Occurrence) => void;
  onChange: (t: Task) => void;
  loading: boolean;
}) {
  const days = Array.from({ length: 30 }, (_, i) => addDays(from, i))
    .map((d) => ({ d, list: items.filter((o) => sameDay(o.start, d)) }))
    .filter((x) => x.list.length);
  if (loading) return <div className="h-48 animate-pulse rounded-2xl bg-muted/60" />;
  if (!days.length)
    return <p className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">Nothing planned in the next 30 days.</p>;
  return (
    <div className="space-y-4">
      {days.map(({ d, list }) => (
        <section key={d.toISOString()} className="rounded-2xl border border-border bg-card p-3 sm:p-4">
          <h3 className={cn("px-1 text-sm font-semibold", sameDay(d, new Date()) && "text-accent")}>
            {sameDay(d, new Date()) ? "Today · " : ""}
            {fmtDay(d, { weekday: "long", day: "numeric", month: "long" })}
          </h3>
          <ul className="mt-2 space-y-1">
            {list.map((o) => {
              const person = people.get(o.task.personId ?? "");
              const done = o.task.status === "done";
              return (
                <li key={o.key} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/50">
                  <span className="nums w-12 shrink-0 text-xs text-muted-foreground">{o.task.allDay ? "All day" : fmtTime(o.start)}</span>
                  <span className="h-8 w-[3px] shrink-0 rounded-full" style={{ background: personColor(person) }} />
                  <button type="button" onClick={() => onItem(o)} className="min-w-0 flex-1 text-left">
                    <span className={cn("block truncate text-sm", done && "text-muted-foreground line-through", isOverdue(o) && "text-rose-500")}>{o.task.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {o.task.kind === "event" ? "Event" : "Task"}
                      {person && !person.isSelf && ` · ${person.name}`}
                      {o.end && !o.task.allDay && ` · until ${fmtTime(o.end)}`}
                    </span>
                  </button>
                  {o.task.kind === "task" && !o.ghost && (
                    <button
                      type="button"
                      onClick={async () => onChange(await toggleDone(o.task))}
                      aria-label={done ? "Mark not done" : "Mark done"}
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                        done ? "border-emerald-500 bg-emerald-500 text-white" : "border-border hover:border-emerald-500"
                      )}
                    >
                      {done && <Check className="size-3.5" strokeWidth={3} />}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
