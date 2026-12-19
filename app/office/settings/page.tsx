"use client";

import * as React from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, LogOut, ShieldAlert, UserRound } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useOffice } from "@/components/office/office-context";
import { BackupCard, ClaudeCard, EmailCard } from "@/components/office/settings-extras";

const fieldClass =
  "mt-1.5 w-full rounded-md border border-border bg-background px-3.5 py-2.5 text-base text-foreground transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring sm:text-[0.95rem]";

function PasswordField({ label, name, autoComplete, show }: { label: string; name: string; autoComplete: string; show: boolean }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input name={name} type={show ? "text" : "password"} required autoComplete={autoComplete} className={fieldClass} />
    </label>
  );
}

export default function SettingsPage() {
  const { user, signOut } = useOffice();
  const [show, setShow] = React.useState(false);
  const [status, setStatus] = React.useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = React.useState("");

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const currentPassword = String(data.get("current"));
    const newPassword = String(data.get("next"));
    if (newPassword !== String(data.get("confirm"))) {
      setStatus("error");
      setMessage("The new passwords don't match.");
      return;
    }
    if (newPassword.length < 10) {
      setStatus("error");
      setMessage("Use at least 10 characters for the new password.");
      return;
    }
    setStatus("saving");
    try {
      await api("/auth/change-password", { method: "POST", json: { currentPassword, newPassword } });
      form.reset();
      setStatus("saved");
      setMessage("Password changed. Any other devices have been signed out.");
    } catch (err) {
      setStatus("error");
      setMessage((err as Error).message);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
      <section className="h-fit rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 font-semibold">
          <UserRound className="size-4 text-accent" /> Account
        </h2>
        <dl className="mt-5 space-y-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Name</dt>
            <dd className="mt-0.5 font-medium">{user.name}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Email</dt>
            <dd className="mt-0.5 break-all font-medium">{user.email}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Access</dt>
            <dd className="mt-0.5 font-medium">Owner (only account)</dd>
          </div>
        </dl>
        <Button variant="secondary" className="mt-6 w-full sm:w-auto" onClick={signOut}>
          <LogOut /> Sign out of this device
        </Button>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <KeyRound className="size-4 text-accent" /> Change password
          </h2>
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {show ? "Hide" : "Show"}
          </button>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">At least 10 characters. Changing it signs out your other devices.</p>
        <form onSubmit={onSubmit} className="mt-5 space-y-4" onChange={() => status !== "saving" && setStatus("idle")}>
          <PasswordField label="Current password" name="current" autoComplete="current-password" show={show} />
          <div className="grid gap-4 sm:grid-cols-2">
            <PasswordField label="New password" name="next" autoComplete="new-password" show={show} />
            <PasswordField label="Confirm new password" name="confirm" autoComplete="new-password" show={show} />
          </div>
          <Button type="submit" disabled={status === "saving"}>
            {status === "saving" ? <Loader2 className="animate-spin" /> : <KeyRound />} Update password
          </Button>
          <div role="status" aria-live="polite" className="min-h-[1.5rem]">
            {(status === "saved" || status === "error") && (
              <p
                className={cn(
                  "flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm",
                  status === "saved"
                    ? "border-[color-mix(in_oklab,var(--success)_40%,var(--border))] bg-[color-mix(in_oklab,var(--success)_8%,transparent)]"
                    : "border-[color-mix(in_oklab,var(--destructive)_40%,var(--border))] bg-[color-mix(in_oklab,var(--destructive)_8%,transparent)]"
                )}
              >
                {status === "saved" ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                ) : (
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
                )}
                {message}
              </p>
            )}
          </div>
        </form>
      </section>

      <ClaudeCard />
      <EmailCard />
      <BackupCard />
    </div>
  );
}
