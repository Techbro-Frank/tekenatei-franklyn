"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  /** Extra text for the tooltip, e.g. "12 items". */
  note?: string;
  style?: React.CSSProperties;
}

/**
 * Ranked horizontal bars: name and amount as text, the bar for size. Used for
 * categories and people. `barClass` colours the bars (one hue, or per-row
 * colour through `style`).
 */
export function BarList({
  data,
  format,
  barClass = "bg-accent",
  selected,
  onSelect,
  swatch,
}: {
  data: BarDatum[];
  format: (n: number) => string;
  barClass?: string;
  selected?: string | null;
  onSelect?: (key: string) => void;
  swatch?: boolean;
}) {
  const max = Math.max(...data.map((d) => d.value), 0);
  const total = data.reduce((n, d) => n + d.value, 0);
  return (
    <ul className="space-y-1">
      {data.map((d) => {
        const pct = total ? Math.round((d.value / total) * 100) : 0;
        const Tag = onSelect ? "button" : "div";
        return (
          <li key={d.key}>
            <Tag
              {...(onSelect ? { type: "button" as const, onClick: () => onSelect(d.key), "aria-pressed": selected === d.key } : {})}
              title={`${d.label}: ${format(d.value)} (${pct}%)${d.note ? ` · ${d.note}` : ""}`}
              className={cn(
                "group block w-full rounded-lg px-2 py-2 text-left transition-colors",
                onSelect && "hover:bg-muted/60",
                selected === d.key && "bg-muted",
                selected && selected !== d.key && "opacity-50",
              )}
            >
              <span className="flex items-baseline gap-2 text-sm">
                {swatch && <span style={d.style} className="size-2.5 shrink-0 translate-y-[1px] rounded-sm bg-[var(--c-light)] dark:bg-[var(--c-dark)]" aria-hidden />}
                <span className="min-w-0 flex-1 truncate font-medium">{d.label}</span>
                <span className="nums shrink-0 font-semibold">{format(d.value)}</span>
                <span className="nums w-10 shrink-0 text-right text-xs text-muted-foreground">{pct}%</span>
              </span>
              <span className="mt-1.5 block h-2 rounded-r-[4px] bg-muted/60">
                <span style={{ ...d.style, width: `${max ? Math.max(1.5, (d.value / max) * 100) : 0}%` }} className={cn("block h-2 rounded-r-[4px] transition-[width] duration-500", barClass)} />
              </span>
            </Tag>
          </li>
        );
      })}
    </ul>
  );
}

/** Columns over time (days of a month, or months of a year), with a hover tooltip. */
export function ColumnChart({
  data,
  format,
  formatAxis,
  tickEvery = 1,
  highlight,
  onSelect,
  height = 176,
}: {
  data: BarDatum[];
  format: (n: number) => string;
  formatAxis: (n: number) => string;
  tickEvery?: number;
  highlight?: string;
  onSelect?: (key: string) => void;
  height?: number;
}) {
  const [hover, setHover] = React.useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 0);
  const top = niceMax(max);
  const ticks = [top, top / 2, 0];
  const h = hover !== null ? data[hover] : null;

  return (
    <div className="flex gap-2">
      {/* y axis */}
      <div className="nums relative w-12 shrink-0 text-right text-[0.65rem] text-muted-foreground" style={{ height }}>
        {ticks.map((t, i) => (
          <span key={i} className="absolute right-0 -translate-y-1/2" style={{ top: `${(i / 2) * 100}%` }}>
            {formatAxis(t)}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative" style={{ height }} onMouseLeave={() => setHover(null)}>
          {ticks.map((_, i) => (
            <span key={i} className={cn("absolute inset-x-0 border-t", i === 2 ? "border-border" : "border-dashed border-border/60")} style={{ top: `${(i / 2) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, i) => {
              const Tag = onSelect ? "button" : "div";
              return (
                <Tag
                  key={d.key}
                  {...(onSelect ? { type: "button" as const, onClick: () => onSelect(d.key) } : {})}
                  aria-label={`${d.label}: ${format(d.value)}`}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  className="relative flex h-full min-w-0 flex-1 items-end justify-center"
                >
                  {hover === i && <span className="absolute inset-0 rounded-sm bg-muted/50" aria-hidden />}
                  <span
                    className={cn(
                      "relative block w-full max-w-7 rounded-t-[4px] transition-[height] duration-500",
                      d.value ? (highlight === d.key ? "bg-accent" : "bg-[color-mix(in_oklab,var(--accent)_70%,transparent)]") : "",
                    )}
                    style={{ height: d.value && top ? `max(2px, ${(d.value / top) * 100}%)` : 0 }}
                  />
                </Tag>
              );
            })}
          </div>
          {h && hover !== null && (
            <div
              role="status"
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-elevated"
              style={{ left: `${Math.min(88, Math.max(12, ((hover + 0.5) / data.length) * 100))}%` }}
            >
              <span className="block text-muted-foreground">{h.label}</span>
              <span className="nums block text-sm font-semibold">{format(h.value)}</span>
              {h.note && <span className="block text-muted-foreground">{h.note}</span>}
            </div>
          )}
        </div>
        {/* x axis */}
        <div className="mt-1.5 flex gap-[2px] text-[0.65rem] text-muted-foreground">
          {data.map((d, i) => (
            <span key={d.key} className="min-w-0 flex-1 text-center">
              {i % tickEvery === 0 ? d.label.split(" ")[0] : ""}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A round number just above the largest value, so the axis reads cleanly. */
function niceMax(n: number) {
  if (n <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= n) return m * p;
  return 10 * p;
}
