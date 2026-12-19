"use client";

import * as React from "react";
import { CheckCircle2, CircleDashed, Copy, DatabaseBackup, Download, Eye, Loader2, Mail, PlugZap, Send, Unplug } from "lucide-react";
import { api, API_URL } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";

interface EmailStatus {
  configured: boolean;
  scheduler: boolean;
  to: string | null;
  from: string;
}

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      {ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
      <span className={cn(!ok && "text-muted-foreground")}>{children}</span>
    </li>
  );
}

/** Email digest, reminders and message alerts: what's set up, a preview and a test send. */
export function EmailCard() {
  const [status, setStatus] = React.useState<EmailStatus | null>(null);
  const [sending, setSending] = React.useState(false);
  const [result, setResult] = React.useState<{ ok: boolean; text: string } | null>(null);

  React.useEffect(() => {
    api<EmailStatus>("/email/status").then(setStatus, () => {});
  }, []);

  const test = async () => {
    setSending(true);
    setResult(null);
    try {
      await api("/email/test", { method: "POST" });
      setResult({ ok: true, text: `Sent. Check ${status?.to ?? "your inbox"}.` });
    } catch (e) {
      setResult({ ok: false, text: (e as Error).message });
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <h2 className="flex items-center gap-2 font-semibold">
        <Mail className="size-4 text-accent" /> Email
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        A digest of your day every morning at 6:00, an email when a reminder comes due, and a note whenever someone writes through the contact form.
      </p>
      {!status ? (
        <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Checking…
        </p>
      ) : (
        <>
          <ul className="mt-5 space-y-2.5 text-sm">
            <Check ok={status.configured}>{status.configured ? <>Sending through Resend as <span className="font-medium">{status.from}</span></> : <>Not connected yet: add <code className="text-xs">RESEND_API_KEY</code> to the API on Vercel</>}</Check>
            <Check ok={status.scheduler}>{status.scheduler ? "Schedule is on (digest daily, reminders every 10 minutes)" : <>Schedule is off: add <code className="text-xs">CRON_SECRET</code> to the API and to GitHub</>}</Check>
            <Check ok={!!status.to}>Goes to <span className="font-medium break-all">{status.to ?? "nobody yet"}</span></Check>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={`${API_URL}/email/preview`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "secondary" })}>
              <Eye /> Preview today&rsquo;s digest
            </a>
            <Button onClick={test} disabled={sending || !status.configured}>
              {sending ? <Loader2 className="animate-spin" /> : <Send />} Send a test
            </Button>
          </div>
          {result && (
            <p role="status" className={cn("mt-4 text-sm", result.ok ? "text-success" : "text-destructive")}>
              {result.text}
            </p>
          )}
        </>
      )}
    </section>
  );
}

/** Downloads everything in The Office as one JSON file. */
export function BackupCard() {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const download = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/export`, { credentials: "include" });
      if (!res.ok) throw new Error(`The backup failed (${res.status}).`);
      const name = `the-office-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement("a"), { href: url, download: name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="h-fit rounded-2xl border border-border bg-card p-6">
      <h2 className="flex items-center gap-2 font-semibold">
        <DatabaseBackup className="size-4 text-accent" /> Backup
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Download everything (spaces, notes, tasks, goals, learning, shopping, your log and messages) as one file. Uploaded pictures and files stay in storage and are listed by name.
      </p>
      <Button variant="secondary" className="mt-6" onClick={download} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Download />} Download backup
      </Button>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </section>
  );
}

interface Connection {
  id: string;
  app: string;
  createdAt: string;
  lastUsedAt: string | null;
}

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "not yet");

/** How to connect Claude to The Office, and the apps connected now. */
export function ClaudeCard() {
  const url = `${API_URL}/mcp`;
  const [connections, setConnections] = React.useState<Connection[] | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    api<{ connections: Connection[] }>("/oauth/connections").then((r) => setConnections(r.connections), () => setConnections([]));
  }, []);

  const copy = async () => {
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const revoke = async (c: Connection) => {
    if (!window.confirm(`Disconnect ${c.app}? It will lose access to The Office straight away.`)) return;
    await api(`/oauth/connections/${c.id}`, { method: "DELETE" }).catch(() => {});
    setConnections((cs) => cs?.filter((x) => x.id !== c.id) ?? null);
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6 lg:col-span-2">
      <h2 className="flex items-center gap-2 font-semibold">
        <PlugZap className="size-4 text-accent" /> Claude
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Connect Claude (claude.ai, the desktop and mobile apps, Cowork) so you can ask it to read, add, change or delete anything in The Office from a chat.
      </p>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Connector URL</p>
          <div className="mt-1.5 flex gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm">{url}</code>
            <Button variant="secondary" onClick={copy}>
              {copied ? <CheckCircle2 /> : <Copy />} {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>In Claude, open Settings → Connectors → Add custom connector.</li>
            <li>Name it &ldquo;The Office&rdquo; and paste the URL above. Leave the advanced settings empty.</li>
            <li>Press Connect. You&rsquo;ll come back here to sign in and press Allow.</li>
            <li>In a chat, turn The Office on from the tools menu, then ask away, e.g. &ldquo;log ₦500 for water&rdquo;.</li>
          </ol>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">Connected now</p>
          {!connections ? (
            <Loader2 className="mt-3 size-4 animate-spin text-muted-foreground" />
          ) : !connections.length ? (
            <p className="mt-2 text-sm text-muted-foreground">Nothing is connected yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
              {connections.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-3.5 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{c.app}</span>
                    <span className="block text-xs text-muted-foreground">
                      Connected {when(c.createdAt)} · last used {when(c.lastUsedAt)}
                    </span>
                  </span>
                  <button type="button" onClick={() => void revoke(c)} className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-destructive hover:bg-muted">
                    <Unplug className="size-3.5" /> Disconnect
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
