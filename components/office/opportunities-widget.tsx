"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Compass, Flag } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { colorVars, swatchBg } from "@/lib/expenses";
import { addDays, countdown, fmtDay, groupOf, isClosed, todayKey, type Opportunity } from "@/lib/opportunities";

/** Dashboard card: application deadlines and events in the next 45 days. */
export function OpportunitiesWidget() {
  const [items, setItems] = React.useState<Opportunity[] | null>(null);
  React.useEffect(() => {
    api<{ opportunities: Opportunity[] }>("/opportunities").then((r) => setItems(r.opportunities), () => setItems([]));
  }, []);

  const today = todayKey();
  const until = addDays(today, 45);
  const rows = (items ?? [])
    .filter((o) => !isClosed(o))
    .flatMap((o) => [
      ...(o.deadline && o.deadline >= today && o.deadline <= until ? [{ o, at: o.deadline, deadline: true }] : []),
      ...(o.startDate && o.startDate >= today && o.startDate <= until ? [{ o, at: o.startDate, deadline: false }] : []),
    ])
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(0, 5);

  return (
    <section className="min-w-0 rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
        <h3 className="flex items-center gap-2 font-semibold">
          <Compass className="size-4 text-accent" /> Opportunities coming up
        </h3>
        <Link href="/office/opportunities" className="inline-flex items-center gap-1 text-sm text-accent underline-offset-4 hover:underline">
          See all <ArrowRight className="size-3.5" />
        </Link>
      </div>
      {items === null ? (
        <div className="space-y-3 p-5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="block h-4 animate-pulse rounded bg-muted" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className="px-6 py-10 text-center text-sm text-muted-foreground">No deadlines or events in the next few weeks.</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map(({ o, at, deadline }) => (
            <li key={`${o.id}-${deadline}`}>
              <Link href={`/office/opportunities?open=${o.id}`} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/50 sm:px-6">
                <span style={colorVars(groupOf(o.category).color)} className={cn("size-2 shrink-0 rounded-full", swatchBg)} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{o.name}</span>
                  <span className={cn("flex items-center gap-1 text-xs", deadline ? "font-medium text-destructive" : "text-muted-foreground")}>
                    {deadline && <Flag className="size-3" />}
                    {deadline ? `Deadline ${fmtDay(at)} · ${countdown(at)}` : `Starts ${fmtDay(at)} · ${countdown(at)}`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
