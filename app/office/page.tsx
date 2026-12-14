"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Inbox, Mail } from "lucide-react";
import { api, type InboxMessage } from "@/lib/api";
import { officeModules, officeNav } from "@/lib/office";
import { cn } from "@/lib/utils";
import { useOffice } from "@/components/office/office-context";
import { TaskPanel } from "@/components/office/task-panel";

const greeting = (h: number) => (h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");

const timeAgo = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

/** Build roadmap for The Office (docs/OFFICE_PLAN.md). */
const roadmap = [
  { phase: 2, label: "Foundation, sign-in & inbox", done: true },
  { phase: 3, label: "Spaces & folders", done: true },
  { phase: 4, label: "Library, learning & shopping list", done: true },
  { phase: 5, label: "Notes & documents", done: true },
  { phase: 6, label: "Tasks & calendar", done: true },
  { phase: 7, label: "Goals, progress & daily log" },
  { phase: 8, label: "Search, reminders & polish" },
];

/** The current minute, ticking live; null during server render (avoids hydration mismatch). */
const subscribeClock = (cb: () => void) => {
  const t = window.setInterval(cb, 15_000);
  return () => window.clearInterval(t);
};
const minuteNow = () => Math.floor(Date.now() / 60_000);

export default function DashboardPage() {
  const { user, unread } = useOffice();
  const minute = React.useSyncExternalStore(subscribeClock, minuteNow, () => null);
  const now = minute === null ? null : new Date(minute * 60_000);
  const [messages, setMessages] = React.useState<InboxMessage[] | null>(null);

  React.useEffect(() => {
    api<{ messages: InboxMessage[] }>("/messages")
      .then((r) => setMessages(r.messages))
      .catch(() => setMessages([]));
  }, []);

  const firstName = user.name.split(" ")[0];
  const done = roadmap.filter((r) => r.done).length;
  const modules = officeNav.flatMap((g) => g.items).filter((m) => m.id !== "dashboard");

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <section className="band bg-spotlight relative overflow-hidden rounded-2xl border border-border bg-background p-6 text-foreground sm:p-8">
        <span
          aria-hidden
          className="pointer-events-none absolute -bottom-12 -right-4 select-none font-display text-[10rem] font-semibold leading-none text-[color-mix(in_oklab,var(--accent)_8%,transparent)]"
        >
          TF
        </span>
        <div className="relative">
          <p className="eyebrow">
            {now ? now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : " "}
          </p>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">
            {now ? greeting(now.getHours()) : "Welcome"}, {firstName}.
          </h2>
          <p className="mt-2 max-w-xl text-muted-foreground">
            {unread > 0
              ? `You have ${unread} unread ${unread === 1 ? "message" : "messages"} waiting in your inbox.`
              : "Your inbox is clear. Here's where everything stands."}
          </p>
        </div>
      </section>

      <TaskPanel mode="today" />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Inbox preview */}
        <section className="min-w-0 rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
            <h3 className="flex items-center gap-2 font-semibold">
              <Inbox className="size-4 text-accent" /> Latest messages
            </h3>
            <Link href="/office/inbox" className="inline-flex items-center gap-1 text-sm text-accent underline-offset-4 hover:underline">
              Open inbox <ArrowRight className="size-3.5" />
            </Link>
          </div>
          {messages === null ? (
            <ul className="divide-y divide-border">
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex gap-3 px-5 py-4 sm:px-6">
                  <span className="size-9 animate-pulse rounded-full bg-muted" />
                  <span className="flex-1 space-y-2">
                    <span className="block h-3 w-1/3 animate-pulse rounded bg-muted" />
                    <span className="block h-3 w-2/3 animate-pulse rounded bg-muted" />
                  </span>
                </li>
              ))}
            </ul>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Mail className="size-5" />
              </span>
              <p className="mt-4 font-medium">No messages yet</p>
              <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                When someone writes through your website&apos;s contact form, it lands here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {messages.slice(0, 4).map((m) => (
                <li key={m.id}>
                  <Link href={`/office/inbox?m=${m.id}`} className="flex gap-3 px-5 py-4 transition-colors hover:bg-muted/50 sm:px-6">
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                        m.read ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground"
                      )}
                    >
                      {m.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={cn("truncate text-sm", !m.read && "font-semibold")}>{m.name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(m.createdAt)}</span>
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">
                        <span className="text-foreground/80">{m.topic}</span> · {m.body}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Build progress */}
        <section className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-baseline justify-between">
            <h3 className="font-semibold">Building The Office</h3>
            <span className="nums text-sm text-muted-foreground">
              {done}/{roadmap.length} phases
            </span>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${(done / roadmap.length) * 100}%` }} />
          </div>
          <ol className="mt-5 space-y-3">
            {roadmap.map((r, i) => {
              const next = !r.done && roadmap.slice(0, i).every((x) => x.done);
              return (
                <li key={r.phase} className="flex items-center gap-3 text-sm">
                  <span
                    className={cn(
                      "nums flex size-6 shrink-0 items-center justify-center rounded-full border text-[0.7rem] font-semibold",
                      r.done && "border-accent bg-accent text-accent-foreground",
                      next && "border-accent text-accent",
                      !r.done && !next && "border-border text-muted-foreground"
                    )}
                  >
                    {r.phase}
                  </span>
                  <span className={cn(r.done ? "text-foreground" : "text-muted-foreground", next && "font-medium text-foreground")}>
                    {r.label}
                  </span>
                  {next && <span className="ml-auto text-xs font-medium text-accent">Next</span>}
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      {/* Modules */}
      <section>
        <h3 className="mb-3 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Your office</h3>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((m) => (
            <li key={m.id}>
              <Link
                href={m.href}
                className="group flex h-full flex-col rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-elevated"
              >
                <span className="flex items-center justify-between">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] text-accent">
                    <m.Icon className="size-[1.1rem]" />
                  </span>
                  {m.id === "inbox" && unread > 0 ? (
                    <span className="nums rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">{unread} new</span>
                  ) : m.phase ? (
                    <span className="text-[0.7rem] font-medium text-muted-foreground">Phase {m.phase}</span>
                  ) : (
                    <span className="text-[0.7rem] font-medium text-success">Live</span>
                  )}
                </span>
                <span className="mt-3 font-medium">{m.label}</span>
                <span className="mt-1 line-clamp-2 text-sm text-muted-foreground">{m.description}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link
              href={officeModules.settings.href}
              className="group flex h-full flex-col rounded-xl border border-dashed border-border p-4 transition-colors hover:border-accent/60"
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <officeModules.settings.Icon className="size-[1.1rem]" />
              </span>
              <span className="mt-3 font-medium">Settings</span>
              <span className="mt-1 text-sm text-muted-foreground">Change your password.</span>
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
