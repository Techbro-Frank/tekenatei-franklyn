"use client";

import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const fieldClass =
  "mt-1.5 w-full rounded-md border border-border bg-background px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring sm:text-[0.95rem]";

/**
 * Sign-in form for the private Office. Authentication isn't connected yet, so every
 * attempt ends in a neutral "couldn't verify" message after a short check.
 * TODO(auth): replace the timeout with a real sign-in call.
 */
export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<"idle" | "checking" | "denied">("idle");
  const [forgot, setForgot] = useState(false);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("checking");
    setForgot(false);
    window.setTimeout(() => setStatus("denied"), 1100);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block text-sm font-medium text-foreground">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          placeholder="you@example.com"
          className={fieldClass}
          onChange={() => status === "denied" && setStatus("idle")}
        />
      </label>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="office-password" className="text-sm font-medium text-foreground">
            Password
          </label>
          <button
            type="button"
            onClick={() => setForgot((f) => !f)}
            className="text-xs font-medium text-accent underline-offset-4 hover:underline"
          >
            Forgot password?
          </button>
        </div>
        <div className="relative">
          <input
            id="office-password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            className={cn(fieldClass, "pr-11")}
            onChange={() => status === "denied" && setStatus("idle")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-1.5 top-[calc(50%+3px)] flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-sm text-muted-foreground">
        <input type="checkbox" name="remember" className="size-4 rounded border-border accent-[var(--primary)]" />
        Keep me signed in on this device
      </label>

      <Button type="submit" size="lg" className="w-full" disabled={status === "checking"}>
        {status === "checking" ? (
          <>
            <Loader2 className="animate-spin" /> Signing in…
          </>
        ) : (
          <>
            Sign in <ArrowRight />
          </>
        )}
      </Button>

      <div role="status" aria-live="polite" className="min-h-[1.25rem] text-sm">
        {status === "denied" && (
          <p className="flex items-start gap-2 rounded-md border border-[color-mix(in_oklab,var(--destructive)_40%,var(--border))] bg-[color-mix(in_oklab,var(--destructive)_8%,transparent)] px-3 py-2.5 text-foreground">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
            We couldn&apos;t verify those details. Please check them and try again.
          </p>
        )}
        {forgot && status !== "denied" && (
          <p className="text-muted-foreground">Access is by invitation only. Contact the administrator to reset your password.</p>
        )}
      </div>
    </form>
  );
}
