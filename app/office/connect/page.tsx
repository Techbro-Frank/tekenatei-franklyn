"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Check, Loader2, PlugZap, ShieldCheck, X } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

const KEYS = ["response_type", "client_id", "redirect_uri", "code_challenge", "code_challenge_method", "state"] as const;

/** Where the owner approves an app (Claude) that wants to connect to The Office. */
export default function ConnectPage() {
  const search = useSearchParams();
  const params = Object.fromEntries(KEYS.map((k) => [k, search.get(k) ?? ""]).filter(([, v]) => v));
  const qs = new URLSearchParams(params).toString();
  const [app, setApp] = React.useState<{ name: string; redirectHost: string } | null>(null);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState<"allow" | "deny" | null>(null);

  React.useEffect(() => {
    api<{ name: string; redirectHost: string }>(`/oauth/request?${qs}`).then(setApp, (e: Error) => setError(e.message));
  }, [qs]);

  const allow = async () => {
    setBusy("allow");
    try {
      const { redirect } = await api<{ redirect: string }>("/oauth/approve", { method: "POST", json: params });
      window.location.href = redirect;
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  };
  const deny = () => {
    setBusy("deny");
    const url = new URL(params.redirect_uri!);
    url.searchParams.set("error", "access_denied");
    if (params.state) url.searchParams.set("state", params.state);
    window.location.href = url.toString();
  };

  return (
    <div className="mx-auto max-w-lg">
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <span className="flex size-12 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] text-accent">
          <PlugZap className="size-6" />
        </span>
        {error ? (
          <>
            <h2 className="mt-5 text-xl font-semibold">This connection can&rsquo;t continue</h2>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
            <p className="mt-2 text-sm text-muted-foreground">Go back to Claude and try connecting again.</p>
          </>
        ) : !app ? (
          <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Checking the request…
          </p>
        ) : (
          <>
            <h2 className="mt-5 text-xl font-semibold">Connect {app.name} to The Office?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {`${app.name} will be able to do everything you can do here when you’re signed in:`}
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {["Read your tasks, calendar, goals, notes, log, learning, shopping, expenses and ventures", "Create and change them for you", "Delete things (it should ask you first)"].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" /> {t}
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" />
              It never sees your password, and you can disconnect it any time in Settings. You&rsquo;ll be sent back to {app.redirectHost}.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <Button variant="secondary" onClick={deny} disabled={!!busy}>
                {busy === "deny" ? <Loader2 className="animate-spin" /> : <X />} Don&rsquo;t allow
              </Button>
              <Button onClick={allow} disabled={!!busy}>
                {busy === "allow" ? <Loader2 className="animate-spin" /> : <Check />} Allow
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
