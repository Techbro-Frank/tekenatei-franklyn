"use client";

import * as React from "react";
import { CheckCircle2, CircleDashed, DatabaseBackup, Download, Eye, Loader2, Mail, Send } from "lucide-react";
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
