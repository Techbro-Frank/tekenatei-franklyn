import { spaceColors } from "./spaces";

export type Repeat = "none" | "daily" | "weekdays" | "weekly" | "monthly";
export type Priority = "low" | "medium" | "high";
export type TaskStatus = "todo" | "active" | "done";

export interface Person {
  id: string;
  name: string;
  color: string;
  isSelf: boolean;
  position: number;
}

export interface Task {
  id: string;
  kind: "task" | "event";
  title: string;
  description: string | null;
  personId: string | null;
  spaceId: string | null;
  priority: Priority;
  status: TaskStatus;
  startAt: string | null;
  endAt: string | null;
  allDay: boolean;
  repeat: Repeat;
  repeatUntil: string | null;
  remindMinutes: number | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** One appearance of a task on the calendar (repeating tasks appear many times). */
export interface Occurrence {
  key: string;
  task: Task;
  start: Date;
  end: Date | null;
  /** A later date of a repeating item (the real row is its first date). */
  ghost: boolean;
}

export const repeatLabels: Record<Repeat, string> = {
  none: "Doesn't repeat",
  daily: "Every day",
  weekdays: "Every weekday (Mon–Fri)",
  weekly: "Every week",
  monthly: "Every month",
};

export const reminderOptions: { value: number | null; label: string }[] = [
  { value: null, label: "No reminder" },
  { value: 0, label: "At the time" },
  { value: 5, label: "5 minutes before" },
  { value: 15, label: "15 minutes before" },
  { value: 30, label: "30 minutes before" },
  { value: 60, label: "1 hour before" },
  { value: 120, label: "2 hours before" },
  { value: 1440, label: "1 day before" },
];

export const personColor = (p: Person | undefined | null) => spaceColors[p?.color ?? "slate"] ?? spaceColors.slate;

/** Tell the rest of the Office (e.g. reminders) that tasks changed. */
export const tasksChanged = () => window.dispatchEvent(new Event("office:tasks-changed"));

// ── Dates (all in the browser's local time) ─────────────────────────────────

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());
export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
/** Weeks start on Monday. */
export const startOfWeek = (d: Date) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));
export const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

const pad = (n: number) => String(n).padStart(2, "0");
export const dateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const timeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const fromInputs = (date: string, time = "00:00") => {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  return new Date(y, m - 1, d, h, min);
};

export const fmtTime = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const fmtDay = (d: Date, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) =>
  d.toLocaleDateString("en-GB", opts);

/** The next date of a repeating item, same time of day. */
export function nextDate(d: Date, repeat: Repeat): Date | null {
  if (repeat === "none") return null;
  if (repeat === "daily") return addDays(d, 1);
  if (repeat === "weekly") return addDays(d, 7);
  if (repeat === "weekdays") {
    let n = addDays(d, 1);
    while (n.getDay() === 0 || n.getDay() === 6) n = addDays(n, 1);
    return n;
  }
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), lastDay), d.getHours(), d.getMinutes());
}

/** Every appearance of the tasks between from and to (repeating ones expanded). */
export function occurrences(tasks: Task[], from: Date, to: Date): Occurrence[] {
  const out: Occurrence[] = [];
  for (const task of tasks) {
    if (!task.startAt) continue;
    let start = new Date(task.startAt);
    const length = task.endAt ? new Date(task.endAt).getTime() - start.getTime() : null;
    const until = task.repeatUntil ? new Date(task.repeatUntil) : null;
    for (let i = 0; i < 400 && start < to; i++) {
      if (until && start > until) break;
      const end = length !== null ? new Date(start.getTime() + length) : null;
      if ((end ?? start) >= from || start >= from) out.push({ key: `${task.id}:${i}`, task, start, end, ghost: i > 0 });
      const next = task.status === "done" ? null : nextDate(start, task.repeat);
      if (!next) break;
      start = next;
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime() || Number(a.task.allDay) - Number(b.task.allDay));
}

export function isOverdue(o: { task: Task; start: Date | null; ghost?: boolean }, now = new Date()) {
  if (!o.start || o.task.status === "done" || o.ghost || o.task.kind === "event") return false;
  return o.task.allDay ? startOfDay(o.start) < startOfDay(now) : o.start < now;
}

/** "Today", "Tomorrow", "Mon 21 Dec", with a time for timed items. */
export function whenLabel(t: Task) {
  if (!t.startAt) return "";
  const d = new Date(t.startAt);
  const today = startOfDay(new Date());
  const day = startOfDay(d);
  const diff = Math.round((day.getTime() - today.getTime()) / 86400000);
  const dayLabel = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff === -1 ? "Yesterday" : fmtDay(d);
  return t.allDay ? dayLabel : `${dayLabel}, ${fmtTime(d)}`;
}
