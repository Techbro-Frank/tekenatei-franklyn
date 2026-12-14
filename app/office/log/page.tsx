"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Angry,
  BookCheck,
  BookPlus,
  CheckCircle2,
  Flag,
  Flame,
  Frown,
  Laugh,
  Meh,
  NotebookPen,
  PenLine,
  ShoppingBag,
  Smile,
  Trophy,
  X,
  type LucideIcon,
} from "lucide-react";
import { api } from "@/lib/api";
import { dayKey, keyToDate, type ActivityType, type LogDay, type LogSummary } from "@/lib/log";
import { addDays, fmtTime } from "@/lib/tasks";
import { cn } from "@/lib/utils";

const activityMeta: Record<ActivityType, { Icon: LucideIcon; verb: string; color: string }> = {
  task: { Icon: CheckCircle2, verb: "Finished", color: "text-emerald-500" },
  note: { Icon: NotebookPen, verb: "Wrote", color: "text-accent" },
  "note-edited": { Icon: PenLine, verb: "Edited", color: "text-muted-foreground" },
  resource: { Icon: BookPlus, verb: "Saved", color: "text-sky-500" },
  "resource-done": { Icon: BookCheck, verb: "Completed", color: "text-violet-500" },
  bought: { Icon: ShoppingBag, verb: "Bought", color: "text-orange-500" },
  milestone: { Icon: Flag, verb: "Milestone", color: "text-amber-500" },
  goal: { Icon: Trophy, verb: "Achieved goal", color: "text-emerald-500" },
};

const moods: { value: number; label: string; Icon: LucideIcon }[] = [
  { value: 1, label: "Rough", Icon: Angry },
  { value: 2, label: "Low", Icon: Frown },
  { value: 3, label: "Okay", Icon: Meh },
  { value: 4, label: "Good", Icon: Smile },
  { value: 5, label: "Great", Icon: Laugh },
];

const PAGE = 14;

export default function LogPage() {
  const today = dayKey(new Date());
  const [summary, setSummary] = React.useState<LogSummary | null>(null);
  const [daysList, setDays] = React.useState<LogDay[] | null>(null);
  const [to, setTo] = React.useState(today);
  const [from, setFrom] = React.useState(dayKey(addDays(new Date(), -(PAGE - 1))));
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    api<LogSummary>("/log/summary").then(setSummary, () => {});
  }, []);
  React.useEffect(() => {
    api<{ days: LogDay[] }>(`/log?from=${from}&to=${to}`)
      .then((r) => setDays(r.days))
      .catch((e: Error) => setError(e.message));
  }, [from, to]);

  const jump = (k: string) => {
    const end = keyToDate(k) < addDays(keyToDate(today), -3) ? dayKey(addDays(keyToDate(k), 3)) : today;
    setTo(end);
    setFrom(dayKey(addDays(keyToDate(end), -(PAGE - 1))));
    setDays(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const older = () => {
    const newFrom = dayKey(addDays(keyToDate(from), -PAGE));
    // The API allows 93 days at a time; slide the window if needed.
    if ((keyToDate(to).getTime() - keyToDate(newFrom).getTime()) / 86400000 > 90) setTo(dayKey(addDays(keyToDate(newFrom), PAGE * 2 - 1)));
    setFrom(newFrom);
  };
  const updateDay = (d: LogDay) => setDays((ds) => ds?.map((x) => (x.day === d.day ? d : x)) ?? ds);

  if (error) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{error}</p>;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Track</p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Daily log</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">What you did, learned and decided, day by day. Most of it fills in by itself.</p>
        </div>
      </div>

      <section className="mt-6 grid gap-4 rounded-2xl border border-border bg-card p-5 lg:grid-cols-[auto_1fr] lg:items-center">
        <div className="flex gap-6">
          <Streak label="Current streak" value={summary?.streak.current} hot />
          <Streak label="Best streak" value={summary?.streak.best} />
        </div>
        <Heatmap heat={summary?.heat ?? {}} today={today} onPick={jump} />
      </section>

      {to !== today && (
        <button type="button" onClick={() => jump(today)} className="mt-4 text-sm font-medium text-accent hover:underline">
          ← Back to today
        </button>
      )}

      {daysList === null ? (
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-muted/60" />
          ))}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {daysList.map((d) => (
            <DayCard key={d.day} d={d} today={today} onChange={updateDay} />
          ))}
          <button type="button" onClick={older} className="w-full rounded-xl border border-dashed border-border py-3 text-sm font-medium text-muted-foreground hover:border-accent hover:text-accent">
            Show older days
          </button>
        </div>
      )}
    </div>
  );
}

function Streak({ label, value, hot }: { label: string; value?: number; hot?: boolean }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 flex items-center gap-1.5 text-2xl font-semibold">
        <Flame className={cn("size-5", hot && value ? "text-orange-500" : "text-muted-foreground")} />
        <span className="nums">{value ?? "–"}</span>
        <span className="text-sm font-normal text-muted-foreground">{value === 1 ? "day" : "days"}</span>
      </p>
    </div>
  );
}

/** The last 26 weeks, one square per day; darker = more done. */
function Heatmap({ heat, today, onPick }: { heat: Record<string, number>; today: string; onPick: (k: string) => void }) {
  const end = keyToDate(today);
  const start = addDays(end, -(25 * 7 + ((end.getDay() + 6) % 7)));
  const cols: Date[][] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const col = Math.floor((d.getTime() - start.getTime()) / (7 * 86400000) + 0.01);
    (cols[col] ??= []).push(d);
  }
  const level = (n: number) => (n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4);
  const shade = ["var(--muted)", "color-mix(in oklab, var(--accent) 30%, var(--muted))", "color-mix(in oklab, var(--accent) 55%, var(--muted))", "color-mix(in oklab, var(--accent) 80%, var(--muted))", "var(--accent)"];
  return (
    <div className="min-w-0 overflow-x-auto">
      <div className="flex w-max gap-[3px] lg:ml-auto">
        {cols.map((col, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {col.map((d) => {
              const k = dayKey(d);
              const n = heat[k] ?? 0;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => onPick(k)}
                  title={`${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}: ${n} ${n === 1 ? "thing" : "things"}`}
                  className={cn("size-3 rounded-[3px] transition-transform hover:scale-125", k === today && "ring-1 ring-foreground/60")}
                  style={{ background: shade[level(n)] }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function DayCard({ d, today, onChange }: { d: LogDay; today: string; onChange: (d: LogDay) => void }) {
  const [entry, setEntry] = React.useState("");
  const [reflection, setReflection] = React.useState(d.reflection);
  const [saved, setSaved] = React.useState<"idle" | "saving" | "saved">("idle");
  const [open, setOpen] = React.useState(d.day === today || !!d.reflection || !!d.mood || d.entries.length > 0);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const date = keyToDate(d.day);
  const diff = Math.round((keyToDate(today).getTime() - date.getTime()) / 86400000);
  const heading = diff === 0 ? "Today" : diff === 1 ? "Yesterday" : date.toLocaleDateString("en-GB", { weekday: "long" });
  const empty = !d.activity.length && !d.entries.length && !d.reflection && !d.mood;

  const saveDay = async (patch: { reflection?: string; mood?: number | null }) => {
    setSaved("saving");
    const { day } = await api<{ day: { reflection: string; mood: number | null } }>(`/log/days/${d.day}`, { method: "PUT", json: patch });
    onChange({ ...d, reflection: day.reflection, mood: day.mood });
    setSaved("saved");
  };

  const addEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entry.trim()) return;
    const { entry: made } = await api<{ entry: LogDay["entries"][number] }>(`/log/days/${d.day}/entries`, { method: "POST", json: { text: entry } });
    onChange({ ...d, entries: [...d.entries, made] });
    setEntry("");
  };

  return (
    <motion.section layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("rounded-2xl border border-border bg-card", empty && !open && "bg-card/60")}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 px-5 py-4 text-left">
        <span className="min-w-0 flex-1">
          <span className={cn("font-semibold", diff === 0 && "text-accent")}>{heading}</span>
          <span className="ml-2 text-sm text-muted-foreground">{date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span>
        </span>
        {d.mood && (() => {
          const M = moods[d.mood - 1];
          return <M.Icon className="size-4 text-accent" aria-label={M.label} />;
        })()}
        <span className="nums text-xs text-muted-foreground">{empty ? "Nothing recorded" : `${d.activity.length + d.entries.length} ${d.activity.length + d.entries.length === 1 ? "thing" : "things"}`}</span>
      </button>
      {open && (
        <div className="space-y-5 border-t border-border px-5 py-4">
          {d.activity.length > 0 && (
            <ul className="space-y-1.5">
              {d.activity.map((a, i) => {
                const m = activityMeta[a.type];
                return (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <m.Icon className={cn("mt-0.5 size-4 shrink-0", m.color)} />
                    <span className="min-w-0 flex-1">
                      <span className="text-muted-foreground">{m.verb}</span> {a.title}
                    </span>
                    <span className="nums shrink-0 text-xs text-muted-foreground">{fmtTime(new Date(a.at))}</span>
                  </li>
                );
              })}
            </ul>
          )}

          <div>
            {d.entries.length > 0 && (
              <ul className="mb-2 space-y-1">
                {d.entries.map((e) => (
                  <li key={e.id} className="group flex items-start gap-3 text-sm">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                    <span className="min-w-0 flex-1 whitespace-pre-wrap">{e.text}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/log/entries/${e.id}`, { method: "DELETE" });
                        onChange({ ...d, entries: d.entries.filter((x) => x.id !== e.id) });
                      }}
                      aria-label="Remove entry"
                      className="rounded p-0.5 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100 focus:opacity-100"
                    >
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={addEntry}>
              <input
                value={entry}
                onChange={(e) => setEntry(e.target.value)}
                maxLength={2000}
                placeholder="Add something you did, learned or decided…"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </form>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">How was the day?</span>
              <div className="flex gap-1">
                {moods.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => void saveDay({ mood: d.mood === m.value ? null : m.value })}
                    aria-pressed={d.mood === m.value}
                    title={m.label}
                    className="flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-pressed:bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] aria-pressed:text-accent"
                  >
                    <m.Icon className="size-5" />
                    <span className="text-[0.6rem]">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={reflection}
              onChange={(e) => {
                setReflection(e.target.value);
                setSaved("saving");
                clearTimeout(timer.current);
                const v = e.target.value;
                timer.current = setTimeout(() => void saveDay({ reflection: v }), 800);
              }}
              rows={3}
              maxLength={20000}
              placeholder="A short reflection: what went well, what to do differently…"
              className="mt-2 w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
            />
            {saved !== "idle" && <p className="mt-1 text-right text-xs text-muted-foreground">{saved === "saving" ? "Saving…" : "Saved"}</p>}
          </div>
        </div>
      )}
    </motion.section>
  );
}
