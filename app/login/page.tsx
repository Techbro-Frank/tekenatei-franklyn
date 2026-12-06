import type { Metadata } from "next";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { generatePageMetadata } from "@/lib/metadata";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = generatePageMetadata({
  title: "Sign in",
  description: "Private area.",
  noIndex: true,
});

const fieldClass =
  "mt-1.5 w-full rounded-md border border-border bg-background px-3.5 py-2.5 text-[0.95rem] text-foreground opacity-60";

/** Placeholder for the future private dashboard. Sign-in isn't wired up yet. */
export default function LoginPage() {
  return (
    <div className="bg-spotlight flex min-h-[85vh] items-center justify-center px-4 pb-16 pt-28">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-7 shadow-elevated sm:p-9">
        <span className="flex size-12 items-center justify-center rounded-lg bg-muted text-accent">
          <LockKeyhole className="size-5" />
        </span>
        <h1 className="mt-6 text-3xl font-semibold">Sign in</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          This is a private area for managing the site. It&apos;s being set up and isn&apos;t open yet.
        </p>

        <form className="mt-7 space-y-4">
          <fieldset disabled className="space-y-4">
            <label className="block text-sm font-medium text-foreground">
              Email
              <input type="email" className={fieldClass} autoComplete="off" />
            </label>
            <label className="block text-sm font-medium text-foreground">
              Password
              <input type="password" className={fieldClass} autoComplete="off" />
            </label>
            <button
              type="submit"
              className="h-11 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground opacity-60"
            >
              Sign in · coming soon
            </button>
          </fieldset>
        </form>

        <ButtonLink href="/" variant="link" className="mt-6">
          <ArrowLeft /> Back to the site
        </ButtonLink>
      </div>
    </div>
  );
}
