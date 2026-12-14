"use client";

import * as React from "react";
import { Bell, CalendarClock, ListChecks, Plus, Repeat as RepeatIcon, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { Space } from "@/lib/spaces";
import {
  addDays,
  dateInput,
  fromInputs,
  personColor,
  reminderOptions,
  repeatLabels,
  tasksChanged,
  timeInput,
  type Person,
  type Repeat,
  type Task,
} from "@/lib/tasks";
import { cn } from "@/lib/utils";
import { FormActions, Modal, fieldClass } from "./modal";

export interface TaskDefaults {
  kind?: "task" | "event";
  date?: Date | null;
  /** A start time, e.g. from clicking a slot in the week view. */
  time?: string;
  personId?: string | null;
  spaceId?: string | null;
}

const DURATIONS = [0, 15, 30, 45, 60, 90, 120, 180, 240];
const durationLabel = (m: number) => (m === 0 ? "No set length" : m < 60 ? `${m} min` : `${m / 60} hour${m === 60 ? "" : "s"}`);

/** Add or edit a task or calendar event. */
export function TaskForm({
  open,
  onClose,
  task,
  defaults,
  people,
  spaces,
  onSaved,
  onDeleted,
  onPeopleChange,
}: {
  open: boolean;
  onClose: () => void;
  task?: Task;
  defaults?: TaskDefaults;
  people: Person[];
  spaces: Space[];
  onSaved: (t: Task) => void;
  onDeleted?: (id: string) => void;
  onPeopleChange?: (p: Person[]) => void;
}) {
  const kind = task?.kind ?? defaults?.kind ?? "task";
  return (
    <Modal open={open} onClose={onClose} title={task ? (kind === "event" ? "Edit event" : "Edit task") : "New"}>
      {open && (
        <Fields
          key={task?.id ?? "new"}
          task={task}
          defaults={defaults}
          people={people}
          spaces={spaces}
          onClose={onClose}
          onSaved={onSaved}
          onDeleted={onDeleted}
          onPeopleChange={onPeopleChange}
        />
      )}
    </Modal>
  );
}

function Fields({
  task: t,
  defaults: d,
  people,
  spaces,
  onClose,
  onSaved,
  onDeleted,
  onPeopleChange,
}: {
  task?: Task;
  defaults?: TaskDefaults;
  people: Person[];
  spaces: Space[];
  onClose: () => void;
  onSaved: (t: Task) => void;
  onDeleted?: (id: string) => void;
  onPeopleChange?: (p: Person[]) => void;
}) {
  const start = t?.startAt ? new Date(t.startAt) : d?.date ?? null;
  const end = t?.endAt ? new Date(t.endAt) : null;
  const self = people.find((p) => p.isSelf);

  const [kind, setKind] = React.useState<"task" | "event">(t?.kind ?? d?.kind ?? "task");
  const [title, setTitle] = React.useState(t?.title ?? "");
  const [description, setDescription] = React.useState(t?.description ?? "");
  const [personId, setPersonId] = React.useState(t ? (t.personId ?? "") : (d?.personId ?? self?.id ?? ""));
  const [spaceId, setSpaceId] = React.useState(t?.spaceId ?? d?.spaceId ?? "");
  const [priority, setPriority] = React.useState(t?.priority ?? "medium");
  const [status, setStatus] = React.useState(t?.status ?? "todo");
  const [date, setDate] = React.useState(start ? dateInput(start) : "");
  const [allDay, setAllDay] = React.useState(t ? t.allDay : !d?.time && (d?.kind ?? "task") === "task");
  const [time, setTime] = React.useState(t && !t.allDay && start ? timeInput(start) : (d?.time ?? "09:00"));
  const [duration, setDuration] = React.useState(t && start && end ? Math.round((end.getTime() - start.getTime()) / 60000) : 0);
  const [endDate, setEndDate] = React.useState(end ? dateInput(end) : start ? dateInput(start) : "");
  const [endTime, setEndTime] = React.useState(end && !t?.allDay ? timeInput(end) : addTime(d?.time ?? "09:00", 60));
  const [repeat, setRepeat] = React.useState<Repeat>(t?.repeat ?? "none");
  const [repeatUntil, setRepeatUntil] = React.useState(t?.repeatUntil ? dateInput(new Date(t.repeatUntil)) : "");
  const [remind, setRemind] = React.useState<number | null>(t ? t.remindMinutes : null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const addPerson = async () => {
    const name = window.prompt("Who is this for? (e.g. a colleague or family member)");
    if (!name?.trim()) return;
    const colors = ["blue", "emerald", "rose", "cyan", "orange", "slate"];
    const { person } = await api<{ person: Person }>("/people", { method: "POST", json: { name, color: colors[people.length % colors.length] } });
    onPeopleChange?.([...people, person]);
    setPersonId(person.id);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    let startAt: Date | null = null;
    let endAt: Date | null = null;
    if (date) {
      startAt = fromInputs(date, allDay ? "00:00" : time);
      if (kind === "event") endAt = allDay ? fromInputs(endDate || date, "23:59") : fromInputs(endDate || date, endTime);
      else if (!allDay && duration) endAt = new Date(startAt.getTime() + duration * 60000);
      if (endAt && endAt < startAt) return setError("The end must be after the start.");
    }
    if (repeat !== "none" && !startAt) return setError("Pick a date for a repeating item.");
    setBusy(true);
    const json = {
      kind,
      title,
      description: description || null,
      personId: personId || null,
      spaceId: spaceId || null,
      priority,
      status,
      startAt,
      endAt,
      allDay,
      repeat,
      repeatUntil: repeat !== "none" && repeatUntil ? fromInputs(repeatUntil, "23:59") : null,
      remindMinutes: startAt ? remind : null,
    };
    try {
      const r = t
        ? await api<{ task: Task }>(`/tasks/${t.id}`, { method: "PATCH", json })
        : await api<{ task: Task }>("/tasks", { method: "POST", json });
      onSaved(r.task);
      tasksChanged();
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!t || !window.confirm(`Delete "${t.title}"?${t.repeat !== "none" ? " This removes every repeat." : ""}`)) return;
    await api(`/tasks/${t.id}`, { method: "DELETE" });
    onDeleted?.(t.id);
    tasksChanged();
    onClose();
  };

  const chip =
    "rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-pressed:border-accent aria-pressed:bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] aria-pressed:text-foreground";
  const label = "mb-1.5 block text-xs font-medium text-muted-foreground";

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
        {(["task", "event"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setKind(k);
              if (k === "event" && allDay && !t) setAllDay(false);
            }}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-medium transition-colors",
              kind === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {k === "task" ? <ListChecks className="size-4" /> : <CalendarClock className="size-4" />}
            {k === "task" ? "Task" : "Event"}
          </button>
        ))}
      </div>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        maxLength={300}
        placeholder={kind === "task" ? "What needs doing?" : "Meeting, appointment…"}
        className={cn(fieldClass, "text-base font-medium")}
      />

      <fieldset>
        <legend className={label}>For</legend>
        <div className="flex flex-wrap gap-1.5">
          {people.map((p) => (
            <button key={p.id} type="button" onClick={() => setPersonId(p.id)} aria-pressed={personId === p.id} className={cn(chip, "inline-flex items-center gap-1.5")}>
              <span className="size-2 rounded-full" style={{ background: personColor(p) }} />
              {p.isSelf ? "Me" : p.name}
            </button>
          ))}
          <button type="button" onClick={addPerson} className={cn(chip, "inline-flex items-center gap-1 border-dashed")}>
            <Plus className="size-3" /> Someone else
          </button>
        </div>
      </fieldset>

      <div className="space-y-3 rounded-xl border border-border bg-background p-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[9rem] flex-1">
            <span className={label}>{kind === "event" ? "Starts" : "Date"}</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required={kind === "event"} className={fieldClass} />
          </label>
          {date && !allDay && (
            <label className="w-[7.5rem]">
              <span className={label}>Time</span>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={fieldClass} />
            </label>
          )}
          {date && (
            <label className="flex items-center gap-2 pb-2.5 text-sm">
              <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="size-4 accent-[var(--accent)]" />
              All day
            </label>
          )}
        </div>
        {date && kind === "task" && !allDay && (
          <label className="block">
            <span className={label}>How long</span>
            <select value={duration} onChange={(e) => setDuration(+e.target.value)} className={fieldClass}>
              {DURATIONS.map((m) => (
                <option key={m} value={m}>
                  {durationLabel(m)}
                </option>
              ))}
            </select>
          </label>
        )}
        {date && kind === "event" && (
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-[9rem] flex-1">
              <span className={label}>Ends</span>
              <input type="date" value={endDate} min={date} onChange={(e) => setEndDate(e.target.value)} className={fieldClass} />
            </label>
            {!allDay && (
              <label className="w-[7.5rem]">
                <span className={label}>Time</span>
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={fieldClass} />
              </label>
            )}
          </div>
        )}
        {date && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={cn(label, "flex items-center gap-1")}>
                <RepeatIcon className="size-3" /> Repeat
              </span>
              <select value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)} className={fieldClass}>
                {Object.entries(repeatLabels).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={cn(label, "flex items-center gap-1")}>
                <Bell className="size-3" /> Reminder
              </span>
              <select value={remind ?? ""} onChange={(e) => setRemind(e.target.value === "" ? null : +e.target.value)} className={fieldClass}>
                {reminderOptions.map((o) => (
                  <option key={o.label} value={o.value ?? ""}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            {repeat !== "none" && (
              <label className="block sm:col-span-2">
                <span className={label}>Repeat until (optional)</span>
                <input type="date" value={repeatUntil} min={date} onChange={(e) => setRepeatUntil(e.target.value)} className={fieldClass} />
              </label>
            )}
          </div>
        )}
        {!date && (
          <div className="flex flex-wrap gap-1.5">
            {[
              { l: "Today", d: new Date() },
              { l: "Tomorrow", d: addDays(new Date(), 1) },
              { l: "Next week", d: addDays(new Date(), 7) },
            ].map((x) => (
              <button key={x.l} type="button" onClick={() => setDate(dateInput(x.d))} className={chip}>
                {x.l}
              </button>
            ))}
          </div>
        )}
      </div>

      {kind === "task" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <fieldset>
            <legend className={label}>Priority</legend>
            <div className="grid grid-cols-3 gap-1.5">
              {(["low", "medium", "high"] as const).map((p) => (
                <button key={p} type="button" onClick={() => setPriority(p)} aria-pressed={priority === p} className={cn(chip, "capitalize")}>
                  {p}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className={label}>Status</legend>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                ["todo", "To do"],
                ["active", "Doing"],
                ["done", "Done"],
              ] as const).map(([v, l]) => (
                <button key={v} type="button" onClick={() => setStatus(v)} aria-pressed={status === v} className={chip}>
                  {l}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      {spaces.length > 0 && (
        <label className="block">
          <span className={label}>Space</span>
          <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)} className={fieldClass}>
            <option value="">No space</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="block">
        <span className={label}>Details</span>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={10000} placeholder="Notes, location, agenda…" className={cn(fieldClass, "resize-y")} />
      </label>

      {t && (
        <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-destructive">
          <Trash2 className="size-4" /> Delete
        </button>
      )}
      <FormActions busy={busy} label={t ? "Save" : kind === "task" ? "Add task" : "Add event"} onCancel={onClose} error={error} />
    </form>
  );
}

function addTime(t: string, minutes: number) {
  const [h, m] = t.split(":").map(Number);
  const total = Math.min(23 * 60 + 59, h * 60 + m + minutes);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
