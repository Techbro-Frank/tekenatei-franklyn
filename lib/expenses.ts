import type { Person } from "./tasks";

export interface Expense {
  id: string;
  item: string;
  amount: number;
  currency: string;
  categoryId: string | null;
  personId: string | null;
  day: string; // YYYY-MM-DD
  note: string | null;
  createdAt: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  color: string;
  position: number;
}

export type { Person };

export const currencies = ["NGN", "AED", "USD", "CNY", "EUR", "GBP"];

/**
 * Chart colours for categories: a validated categorical palette, with a
 * separate step for light and dark themes. Assigned to categories in a fixed
 * order and always shown next to the category's name.
 */
export const chartColors: Record<string, { light: string; dark: string }> = {
  blue: { light: "#257de0", dark: "#338ced" },
  orange: { light: "#f47230", dark: "#e76624" },
  aqua: { light: "#00b894", dark: "#00a888" },
  yellow: { light: "#f2a600", dark: "#d28e05" },
  magenta: { light: "#ee7fac", dark: "#e24d8b" },
  green: { light: "#008a17", dark: "#0aac23" },
  violet: { light: "#6a4ce2", dark: "#9887ef" },
  red: { light: "#ec4647", dark: "#eb6263" },
  gray: { light: "#8a8a8a", dark: "#8f8f8f" },
};
export const colorNames = Object.keys(chartColors);

/** CSS variables for a category's colour; use with the `swatch` class names. */
export const colorVars = (color: string | undefined) => {
  const c = chartColors[color ?? "gray"] ?? chartColors.gray!;
  return { "--c-light": c.light, "--c-dark": c.dark } as React.CSSProperties;
};
export const swatchBg = "bg-[var(--c-light)] dark:bg-[var(--c-dark)]";

export const money = (n: number, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: Math.round(n * 100) % 100 ? 2 : 0 }).format(n);

export const compactMoney = (n: number, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(n);

const pad = (n: number) => String(n).padStart(2, "0");
export const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const monthOf = (day: string) => day.slice(0, 7);
export const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
export const daysInMonth = (month: string) => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(y, m, 0).getDate();
};
const at = (day: string) => new Date(`${day}T12:00:00`);
export const monthLabel = (month: string, style: "long" | "short" = "long") =>
  at(`${month}-01`).toLocaleDateString("en-GB", { month: style, year: "numeric" });
export const dayLabel = (day: string) => {
  const t = todayKey();
  if (day === t) return "Today";
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (day === `${y.getFullYear()}-${pad(y.getMonth() + 1)}-${pad(y.getDate())}`) return "Yesterday";
  return at(day).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};
export const shortDay = (day: string) => at(day).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Adds up amounts per currency. */
export function totals(rows: Expense[]) {
  const out = new Map<string, number>();
  for (const e of rows) out.set(e.currency, (out.get(e.currency) ?? 0) + e.amount);
  return out;
}
