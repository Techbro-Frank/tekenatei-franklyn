"use client";

import * as React from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";

/** Shown when a page in The Office breaks, instead of a blank screen. */
export default function OfficeError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--destructive)_12%,transparent)] text-destructive">
        <TriangleAlert className="size-5" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">This page ran into a problem</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">Nothing you saved is lost. Try again, or go back to the dashboard.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>
          <RotateCcw /> Try again
        </Button>
        <ButtonLink href="/office" variant="secondary">
          Dashboard
        </ButtonLink>
      </div>
    </div>
  );
}
