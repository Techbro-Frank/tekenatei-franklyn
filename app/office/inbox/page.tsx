"use client";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Building2, Mail, MailOpen, Reply, Trash2 } from "lucide-react";
import { api, type InboxMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useOffice } from "@/components/office/office-context";

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const short = (iso: string) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

function InboxView() {
  const router = useRouter();
  const selectedId = useSearchParams().get("m");
  const { setUnread } = useOffice();
  const [messages, setMessages] = React.useState<InboxMessage[] | null>(null);
  const [filter, setFilter] = React.useState<"all" | "unread">("all");
  const [error, setError] = React.useState("");


  // Keep the sidebar badge in sync.
  React.useEffect(() => {
    if (messages) setUnread(messages.filter((m) => !m.read).length);
  }, [messages, setUnread]);

  const setRead = React.useCallback((id: string, read: boolean) => {
    setMessages((ms) => ms?.map((m) => (m.id === id ? { ...m, read } : m)) ?? ms);
    api(`/messages/${id}`, { method: "PATCH", json: { read } }).catch(() =>
      setMessages((ms) => ms?.map((m) => (m.id === id ? { ...m, read: !read } : m)) ?? ms)
    );
  }, []);

  React.useEffect(() => {
    api<{ messages: InboxMessage[] }>("/messages")
      .then((r) => {
        setMessages(r.messages);
        // Arrived with ?m= (e.g. from the dashboard): mark that message read.
        const target = r.messages.find((m) => m.id === selectedId);
        if (target && !target.read) setRead(target.id, true);
      })
      .catch((e: Error) => setError(e.message));
    // Load once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = messages?.find((m) => m.id === selectedId) ?? null;

  /** Opens a message (marking it read) or closes the reading pane. */
  const open = (id: string | null) => {
    const m = id ? messages?.find((x) => x.id === id) : undefined;
    if (m && !m.read) setRead(m.id, true);
    router.replace(id ? `/office/inbox?m=${id}` : "/office/inbox", { scroll: false });
  };

  const remove = async (m: InboxMessage) => {
    if (!window.confirm(`Delete the message from ${m.name}? This can't be undone.`)) return;
    await api(`/messages/${m.id}`, { method: "DELETE" });
    setMessages((ms) => ms?.filter((x) => x.id !== m.id) ?? ms);
    open(null);
  };

  const list = (messages ?? []).filter((m) => filter === "all" || !m.read);
  const unreadCount = messages?.filter((m) => !m.read).length ?? 0;

  if (error) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{error}</p>;

  return (
    <div className="grid min-h-[70vh] overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-[22rem_1fr]">
      {/* List */}
      <div className={cn("flex min-w-0 flex-col border-border lg:border-r", selected && "hidden lg:flex")}>
        <div className="flex items-center gap-1 border-b border-border p-3">
          {(["all", "unread"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium capitalize transition-colors",
                filter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {f}
              {f === "unread" && unreadCount > 0 && <span className="nums ml-1.5 opacity-80">{unreadCount}</span>}
            </button>
          ))}
        </div>
        {messages === null ? (
          <div className="space-y-px p-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-muted/60" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Mail className="size-5" />
            </span>
            <p className="mt-4 font-medium">{filter === "unread" ? "All caught up" : "No messages yet"}</p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              {filter === "unread" ? "You've read every message." : "Messages from your website's contact form will appear here."}
            </p>
          </div>
        ) : (
          <ul className="flex-1 divide-y divide-border overflow-y-auto">
            {list.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => open(m.id)}
                  className={cn(
                    "relative flex w-full gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/50",
                    m.id === selectedId && "bg-[color-mix(in_oklab,var(--accent)_10%,transparent)]"
                  )}
                >
                  {!m.read && <span aria-label="Unread" className="absolute left-1.5 top-[1.3rem] size-1.5 rounded-full bg-accent" />}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className={cn("truncate text-sm", !m.read && "font-semibold")}>{m.name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{short(m.createdAt)}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-medium text-accent">{m.topic}</span>
                    <span className="mt-0.5 block truncate text-sm text-muted-foreground">{m.body}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Detail */}
      <div className={cn("min-w-0", !selected && "hidden lg:block")}>
        <AnimatePresence mode="wait" initial={false}>
          {selected ? (
            <motion.article
              key={selected.id}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex h-full flex-col"
            >
              <div className="flex items-center gap-1 border-b border-border p-3">
                <button
                  type="button"
                  onClick={() => open(null)}
                  className="mr-auto inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground lg:invisible"
                >
                  <ArrowLeft className="size-4" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => setRead(selected.id, !selected.read)}
                  title={selected.read ? "Mark as unread" : "Mark as read"}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {selected.read ? <Mail className="size-4" /> : <MailOpen className="size-4" />}
                  <span className="hidden sm:inline">{selected.read ? "Mark unread" : "Mark read"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => remove(selected)}
                  title="Delete"
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground hover:bg-[color-mix(in_oklab,var(--destructive)_12%,transparent)] hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </div>
              <div className="flex-1 p-5 sm:p-8">
                <span className="inline-block rounded-full border border-[color-mix(in_oklab,var(--accent)_40%,var(--border))] px-3 py-1 text-xs font-medium text-accent">
                  {selected.topic}
                </span>
                <h2 className="mt-4 text-2xl font-semibold">{selected.name}</h2>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                  <a href={`mailto:${selected.email}`} className="hover:text-accent">
                    {selected.email}
                  </a>
                  {selected.organisation && (
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="size-3.5" /> {selected.organisation}
                    </span>
                  )}
                  <span>{fmt(selected.createdAt)}</span>
                </div>
                <p className="mt-6 whitespace-pre-wrap break-words leading-relaxed">{selected.body}</p>
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.topic}`)}`}
                  className="mt-8 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Reply className="size-4" /> Reply by email
                </a>
              </div>
            </motion.article>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex h-full flex-col items-center justify-center p-10 text-center text-muted-foreground"
            >
              <MailOpen className="size-8" />
              <p className="mt-3 text-sm">Select a message to read it.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function InboxPage() {
  return (
    <Suspense>
      <InboxView />
    </Suspense>
  );
}
