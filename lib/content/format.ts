import type { YearMonth } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parse(ym: YearMonth) {
  const [y, m] = ym.split("-").map(Number);
  return { y, m };
}

/** "2024-11" → "Nov 2024" */
export function formatYearMonth(ym: YearMonth): string {
  const { y, m } = parse(ym);
  return `${MONTHS[m - 1]} ${y}`;
}

/** "Nov 2024 – Present" */
export function formatRange(start: YearMonth, end: YearMonth | null): string {
  return `${formatYearMonth(start)} – ${end ? formatYearMonth(end) : "Present"}`;
}

/** LinkedIn-style inclusive duration, e.g. "2 yrs 2 mos". */
export function formatDuration(start: YearMonth, end: YearMonth | null, now = new Date()): string {
  const s = parse(start);
  const e = end ? parse(end) : { y: now.getFullYear(), m: now.getMonth() + 1 };
  const total = (e.y - s.y) * 12 + (e.m - s.m) + 1;
  const yrs = Math.floor(total / 12);
  const mos = total % 12;
  const parts: string[] = [];
  if (yrs) parts.push(`${yrs} yr${yrs > 1 ? "s" : ""}`);
  if (mos) parts.push(`${mos} mo${mos > 1 ? "s" : ""}`);
  return parts.join(" ") || "1 mo";
}
