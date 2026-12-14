"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CalendarRange, Flame, GraduationCap, NotebookPen, Target } from "lucide-react";
import { api } from "@/lib/api";
import { defaultYear, type Goal } from "@/lib/goals";
import { kinds, tracksProgress, type Resource } from "@/lib/library";
import type { LogSummary } from "@/lib/log";
import { noteTitle, whenEdited, type NoteSummary } from "@/lib/notes";
import { addDays, occurrences, personColor, sameDay, startOfDay, type Person, type Task } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import { ProgressRing } from "./progress-ring";

/** Loads JSON once; null while loading, [] style fallback on error. */
function useData<T>(path: string, fallback: T) {
  const [data, setData] = React.useState<T | null>(null);
  React.useEffect(() => {
    api<T>(path).then(setData, () => setData(fallback));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  return data;
}

function Card({ title, Icon, href, link, children, className }: { title: string; Icon: React.ElementType; href: string; link: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-2xl border border-border bg-card", className)}>
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h3 className="flex items-center gap-2 font-semibold">
          <Icon className="size-4 text-accent" /> {title}
        </h3>
        <Link href={href} className="inline-flex items-center gap-1 text-sm text-accent underline-offset-4 hover:underline">
          {link} <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="px-1 py-6 text-center text-sm text-muted-foreground">{children}</p>;
const Skeleton = () => <div className="h-24 animate-pulse rounded-xl bg-muted/60" />;

export function StreakChip() {
  const s = useData<LogSummary | null>("/log/summary", null);
  if (!s) return null;
  return (
    <Link
      href="/office/log"
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/70 px-3 py-1.5 text-sm backdrop-blur transition-colors hover:border-accent"
      title={`Best streak: ${s.streak.best} days`}
    >
      <Flame className={cn("size-4", s.streak.current ? "text-orange-500" : "text-muted-foreground")} />
      <span className="nums font-semibold">{s.streak.current}</span>
      <span className="text-muted-foreground">day streak</span>
    </Link>
  );
}

/** The next 7 days: how much is planned each day, in each person's colour. */
export function WeekGlance() {
  const from = startOfDay(new Date());
  const to = addDays(from, 7);
  const data = useData<{ tasks: Task[] }>(`/tasks?from=${from.toISOString()}&to=${to.toISOString()}`, { tasks: [] });
  const people = useData<{ people: Person[] }>("/people", { people: [] });
  const byId = new Map((people?.people ?? []).map((p) => [p.id, p]));
  const items = data ? occurrences(data.tasks, from, to) : [];
  const max = Math.max(3, ...Array.from({ length: 7 }, (_, i) => items.filter((o) => sameDay(o.start, addDays(from, i))).length));
  return (
    <Card title="Week at a glance" Icon={CalendarRange} href="/office/calendar" link="Calendar">
      {!data ? (
        <Skeleton />
      ) : (
        <div className="grid h-full grid-cols-7 gap-1.5">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(from, i);
            const list = items.filter((o) => sameDay(o.start, d));
            return (
              <Link key={i} href="/office/calendar" className="group flex min-w-0 flex-col items-center gap-1.5 rounded-lg py-1 hover:bg-muted/50" title={list.map((o) => o.task.title).join("\n") || "Nothing planned"}>
                <span className={cn("text-[0.65rem] font-semibold uppercase", i === 0 ? "text-accent" : "text-muted-foreground")}>{d.toLocaleDateString("en-GB", { weekday: "short" })}</span>
                <span className="flex h-20 w-full max-w-7 flex-col-reverse gap-0.5 overflow-hidden rounded-md bg-muted/50 p-0.5">
                  {list.slice(0, max).map((o) => (
                    <span
                      key={o.key}
                      className={cn("w-full shrink-0 rounded-sm", o.task.status === "done" && "opacity-40")}
                      style={{ height: `${Math.max(8, 76 / max - 2)}px`, background: personColor(byId.get(o.task.personId ?? "")) }}
                    />
                  ))}
                </span>
                <span className="nums text-xs text-muted-foreground">{list.length || "·"}</span>
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export function GoalsWidget() {
  const year = defaultYear();
  const data = useData<{ goals: Goal[] }>(`/goals?year=${year}`, { goals: [] });
  const list = (data?.goals ?? []).filter((g) => g.status !== "dropped").sort((a, b) => ["high", "medium", "low"].indexOf(a.priority) - ["high", "medium", "low"].indexOf(b.priority));
  return (
    <Card title={`${year} goals`} Icon={Target} href="/office/goals" link="Goals">
      {!data ? (
        <Skeleton />
      ) : !list.length ? (
        <Empty>No goals for {year} yet.</Empty>
      ) : (
        <ul className="space-y-3">
          {list.slice(0, 4).map((g) => (
            <li key={g.id}>
              <Link href="/office/goals" className="flex items-center gap-3 rounded-lg p-1 hover:bg-muted/50">
                <ProgressRing value={g.progress} size={40} stroke={4} color={g.status === "achieved" ? "#10b981" : "var(--accent)"} label={false} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{g.title}</span>
                  <span className="nums text-xs text-muted-foreground">{g.progress}%</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function LearningWidget() {
  const data = useData<{ resources: Resource[] }>("/resources", { resources: [] });
  const list = (data?.resources ?? []).filter((r) => r.status === "active").sort((a, b) => Number(tracksProgress(b.kind)) - Number(tracksProgress(a.kind)));
  return (
    <Card title="Currently learning" Icon={GraduationCap} href="/office/library" link="Library">
      {!data ? (
        <Skeleton />
      ) : !list.length ? (
        <Empty>Nothing in progress. Start a course or book in your library.</Empty>
      ) : (
        <ul className="space-y-3">
          {list.slice(0, 4).map((r) => {
            const { Icon } = kinds[r.kind];
            return (
              <li key={r.id} className="flex items-center gap-3 px-1">
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{r.title}</span>
                  {tracksProgress(r.kind) && (
                    <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${r.progress}%` }} />
                    </span>
                  )}
                </span>
                {tracksProgress(r.kind) && <span className="nums text-xs text-muted-foreground">{r.progress}%</span>}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export function NotesWidget({ className }: { className?: string }) {
  const data = useData<{ notes: NoteSummary[] }>("/notes", { notes: [] });
  const list = [...(data?.notes ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <Card title="Recent notes" Icon={NotebookPen} href="/office/notes" link="Notes" className={className}>
      {!data ? (
        <Skeleton />
      ) : !list.length ? (
        <Empty>No notes yet.</Empty>
      ) : (
        <ul className="space-y-1">
          {list.slice(0, 4).map((n) => (
            <li key={n.id}>
              <Link href={`/office/notes?n=${n.id}`} className="block rounded-lg px-2 py-1.5 hover:bg-muted/50">
                <span className="block truncate text-sm font-medium">{noteTitle(n)}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {whenEdited(n.updatedAt)}
                  {n.preview && ` · ${n.preview}`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
