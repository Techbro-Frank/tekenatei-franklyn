"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, X } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { fmtTime, occurrences, type Task } from "@/lib/tasks";

interface Due {
  key: string;
  title: string;
  start: Date;
}

const FIRED = "office:reminders-fired";
const fired = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(FIRED) ?? "{}");
  } catch {
    return {};
  }
};

/**
 * Reminders while the Office is open: a notification (if allowed) and a
 * card in the corner. Looks a day ahead, refreshes every 5 minutes and
 * whenever tasks change.
 */
export function Reminders() {
  const [showing, setShowing] = React.useState<Due[]>([]);

  React.useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];

    const fire = (d: Due) => {
      const seen = fired();
      if (seen[d.key]) return;
      // Remember for two days so a reload doesn't repeat it.
      const now = Date.now();
      localStorage.setItem(FIRED, JSON.stringify(Object.fromEntries([...Object.entries(seen).filter(([, t]) => now - t < 172800000), [d.key, now]])));
      setShowing((s) => [...s.filter((x) => x.key !== d.key), d].slice(-4));
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
          new Notification(d.title, { body: `${fmtTime(d.start)} · The Office`, tag: d.key, icon: "/icon" });
        } catch {
          /* some browsers only allow notifications from a service worker */
        }
      }
    };

    const schedule = async () => {
      timers.forEach(clearTimeout);
      timers = [];
      const from = new Date(Date.now() - 10 * 60000);
      const to = new Date(Date.now() + 25 * 3600000);
      let tasks: Task[];
      try {
        tasks = (await api<{ tasks: Task[] }>(`/tasks?from=${from.toISOString()}&to=${to.toISOString()}`)).tasks;
      } catch {
        return;
      }
      for (const o of occurrences(tasks, from, new Date(to.getTime() + 1440 * 60000))) {
        if (o.task.remindMinutes === null || o.task.status === "done") continue;
        const at = o.start.getTime() - o.task.remindMinutes * 60000;
        const wait = at - Date.now();
        const d = { key: `${o.task.id}:${o.start.getTime()}:${o.task.remindMinutes}`, title: o.task.title, start: o.start };
        if (wait <= 0 && wait > -10 * 60000) fire(d); // just missed (e.g. the tab was asleep)
        else if (wait > 0 && wait < 25 * 3600000) timers.push(setTimeout(() => fire(d), wait));
      }
    };

    void schedule();
    const every = setInterval(schedule, 5 * 60000);
    const onChange = () => void schedule();
    window.addEventListener("office:tasks-changed", onChange);
    return () => {
      timers.forEach(clearTimeout);
      clearInterval(every);
      window.removeEventListener("office:tasks-changed", onChange);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
      <AnimatePresence>
        {showing.map((d) => (
          <motion.div
            key={d.key}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40 }}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-2xl"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--accent)_16%,transparent)] text-accent">
              <Bell className="size-4" />
            </span>
            <Link href="/office/tasks" className="min-w-0 flex-1" onClick={() => setShowing((s) => s.filter((x) => x.key !== d.key))}>
              <p className="text-xs font-medium text-accent">Reminder · {fmtTime(d.start)}</p>
              <p className="mt-0.5 text-sm font-medium">{d.title}</p>
            </Link>
            <button
              type="button"
              onClick={() => setShowing((s) => s.filter((x) => x.key !== d.key))}
              aria-label="Dismiss"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
