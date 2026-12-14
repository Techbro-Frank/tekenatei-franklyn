"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, ChevronLeft, ChevronRight, ListOrdered, Loader2, Plus, Search, Tags, Trash2, Wallet, X } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useOpenParam } from "@/lib/use-open-param";
import {
  colorNames,
  colorVars,
  compactMoney,
  currencies,
  dayLabel,
  daysInMonth,
  money,
  monthLabel,
  monthOf,
  MONTHS,
  shiftMonth,
  shortDay,
  swatchBg,
  todayKey,
  totals,
  type Expense,
  type ExpenseCategory,
  type Person,
} from "@/lib/expenses";
import { Modal, FormActions, fieldClass } from "@/components/office/modal";
import { BarList, ColumnChart, type BarDatum } from "@/components/office/charts";

type View = "log" | "analysis";
type Scope = "month" | "year";

const card = "rounded-2xl border border-border bg-card";
const label = "text-xs font-medium text-muted-foreground";

export default function ExpensesPage() {
  const params = useSearchParams();
  const [month, setMonth] = React.useState(() => (/^\d{4}-\d{2}$/.test(params.get("month") ?? "") ? params.get("month")! : todayKey().slice(0, 7)));
  const [view, setView] = React.useState<View>("log");
  const [scope, setScope] = React.useState<Scope>("month");
  const [data, setData] = React.useState<{ year: number; rows: Expense[] } | null>(null);
  const [categories, setCategories] = React.useState<ExpenseCategory[]>([]);
  const [people, setPeople] = React.useState<Person[]>([]);
  const [years, setYears] = React.useState<number[]>([]);
  const [error, setError] = React.useState("");
  const [editing, setEditing] = React.useState<Expense | null>(null);
  const [managing, setManaging] = React.useState(false);

  const year = Number(month.slice(0, 4));

  React.useEffect(() => {
    let live = true;
    api<{ expenses: Expense[] }>(`/expenses?from=${year}-01-01&to=${year}-12-31`)
      .then((r) => live && setData({ year, rows: r.expenses }))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [year]);

  React.useEffect(() => {
    api<{ categories: ExpenseCategory[] }>("/expense-categories").then((r) => setCategories(r.categories), () => {});
    api<{ people: Person[] }>("/people").then((r) => setPeople(r.people), () => {});
    api<{ years: number[] }>("/expenses/summary").then((r) => setYears(r.years), () => {});
  }, []);

  const rows = data?.year === year ? data.rows : null;
  useOpenParam(rows, (id) => {
    const found = rows?.find((e) => e.id === id);
    if (found) setEditing(found);
    return !!found;
  });

  const put = (e: Expense) => {
    setData((d) => {
      if (!d) return d;
      const others = d.rows.filter((x) => x.id !== e.id);
      const next = Number(e.day.slice(0, 4)) === d.year ? [e, ...others] : others;
      return { ...d, rows: next.sort((a, b) => b.day.localeCompare(a.day) || b.createdAt.localeCompare(a.createdAt)) };
    });
    if (!years.includes(Number(e.day.slice(0, 4)))) setYears((ys) => [...ys, Number(e.day.slice(0, 4))].sort());
  };
  const drop = (id: string) => setData((d) => (d ? { ...d, rows: d.rows.filter((x) => x.id !== id) } : d));

  if (error && !rows) return <p className={cn(card, "p-6 text-sm text-muted-foreground")}>{error}</p>;

  const monthRows = rows?.filter((e) => monthOf(e.day) === month) ?? [];
  const catById = new Map(categories.map((c) => [c.id, c]));
  const personById = new Map(people.map((p) => [p.id, p]));
  const current = todayKey().slice(0, 7);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Money</p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Expenses</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Log every naira you spend, then see where it all went.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-border bg-card p-1" role="tablist" aria-label="View">
            {(
              [
                ["log", "Log", ListOrdered],
                ["analysis", "Analysis", BarChart3],
              ] as const
            ).map(([v, text, Icon]) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={cn("relative flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors", view === v ? "text-accent-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {view === v && <motion.span layoutId="expenses-view" className="absolute inset-0 rounded-md bg-accent" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                <Icon className="relative size-4" />
                <span className="relative">{text}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setManaging(true)} title="Categories" aria-label="Manage categories" className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground">
            <Tags className="size-4" />
          </button>
        </div>
      </div>

      {/* Period */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {view === "analysis" && (
          <div className="flex rounded-lg border border-border bg-card p-1 text-sm">
            {(["month", "year"] as const).map((s) => (
              <button key={s} type="button" onClick={() => setScope(s)} aria-pressed={scope === s} className={cn("rounded-md px-3 py-1 font-medium capitalize", scope === s ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {s}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center rounded-lg border border-border bg-card">
          <button type="button" aria-label="Previous" onClick={() => setMonth((m) => shiftMonth(m, view === "analysis" && scope === "year" ? -12 : -1))} className="flex size-9 items-center justify-center text-muted-foreground hover:text-foreground">
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-36 text-center text-sm font-semibold">{view === "analysis" && scope === "year" ? year : monthLabel(month)}</span>
          <button type="button" aria-label="Next" onClick={() => setMonth((m) => shiftMonth(m, view === "analysis" && scope === "year" ? 12 : 1))} className="flex size-9 items-center justify-center text-muted-foreground hover:text-foreground">
            <ChevronRight className="size-4" />
          </button>
        </div>
        {month !== current && (
          <button type="button" onClick={() => setMonth(current)} className="rounded-md px-3 py-2 text-sm font-medium text-accent hover:underline">
            This month
          </button>
        )}
        {years.length > 1 && (
          <div className="ml-auto flex flex-wrap gap-1">
            {years.map((y) => (
              <button key={y} type="button" onClick={() => setMonth(`${y}-${y === Number(current.slice(0, 4)) ? current.slice(5) : "12"}`)} className={cn("rounded-md px-2.5 py-1 text-xs font-medium", y === year ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {y}
              </button>
            ))}
          </div>
        )}
      </div>

      {!rows ? (
        <div className="mt-10 flex justify-center text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />
        </div>
      ) : view === "log" ? (
        <LogView month={month} rows={monthRows} yearRows={rows} categories={categories} people={people} catById={catById} personById={personById} onSaved={put} onOpen={setEditing} onPeople={setPeople} />
      ) : (
        <Analysis
          scope={scope}
          month={month}
          rows={scope === "month" ? monthRows : rows}
          catById={catById}
          personById={personById}
          onOpen={setEditing}
          onMonth={(m) => {
            setMonth(m);
            setScope("month");
          }}
        />
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit expense">
        {editing && (
          <EditExpense
            key={editing.id}
            expense={editing}
            categories={categories}
            people={people}
            onClose={() => setEditing(null)}
            onSaved={(e) => {
              put(e);
              setEditing(null);
            }}
            onDeleted={() => {
              drop(editing.id);
              setEditing(null);
            }}
          />
        )}
      </Modal>
      <Modal open={managing} onClose={() => setManaging(false)} title="Categories">
        <ManageCategories categories={categories} onChange={setCategories} />
      </Modal>
    </div>
  );
}

// ── Log

function Stat({ title, value, sub, big }: { title: string; value: string; sub?: string; big?: boolean }) {
  return (
    <div className={cn(card, "p-4 sm:p-5")}>
      <p className={label}>{title}</p>
      <p className={cn("nums mt-1.5 font-display font-semibold leading-tight", big ? "text-2xl text-accent sm:text-3xl" : "text-xl sm:text-2xl")}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

/** The naira total (or the first currency used), and any other currencies as extra text. */
const totalParts = (rows: Expense[]) => {
  const t = totals(rows);
  const parts = [...t.entries()].sort(([a], [b]) => (a === "NGN" ? -1 : b === "NGN" ? 1 : a.localeCompare(b))).map(([c, n]) => money(n, c));
  return { main: parts[0] ?? money(0), extra: parts.slice(1).map((p) => `+ ${p}`).join(" ") };
};
const totalText = (rows: Expense[]) => {
  const { main, extra } = totalParts(rows);
  return extra ? `${main} ${extra}` : main;
};
const withExtra = (rows: Expense[], sub: string) => {
  const { extra } = totalParts(rows);
  return extra ? `${extra} · ${sub}` : sub;
};

function LogView({
  month,
  rows,
  yearRows,
  categories,
  people,
  catById,
  personById,
  onSaved,
  onOpen,
  onPeople,
}: {
  month: string;
  rows: Expense[];
  yearRows: Expense[];
  categories: ExpenseCategory[];
  people: Person[];
  catById: Map<string, ExpenseCategory>;
  personById: Map<string, Person>;
  onSaved: (e: Expense) => void;
  onOpen: (e: Expense) => void;
  onPeople: (p: Person[]) => void;
}) {
  const [q, setQ] = React.useState("");
  const [cat, setCat] = React.useState("");
  const [who, setWho] = React.useState("");
  const today = todayKey();
  const isCurrent = monthOf(today) === month;
  const todayRows = rows.filter((e) => e.day === today);
  const ngn = rows.filter((e) => e.currency === "NGN").reduce((n, e) => n + e.amount, 0);
  const daysSoFar = isCurrent ? Number(today.slice(8)) : daysInMonth(month);

  const shown = rows.filter(
    (e) =>
      (!q || `${e.item} ${e.note ?? ""}`.toLowerCase().includes(q.toLowerCase())) &&
      (!cat || (cat === "none" ? !e.categoryId : e.categoryId === cat)) &&
      (!who || (who === "none" ? !e.personId : e.personId === who)),
  );
  const byDay = new Map<string, Expense[]>();
  for (const e of shown) byDay.set(e.day, [...(byDay.get(e.day) ?? []), e]);

  return (
    <div className="mt-6 space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat big title={`Spent in ${monthLabel(month, "short").split(" ")[0]}`} value={totalParts(rows).main} sub={withExtra(rows, `${rows.length} ${rows.length === 1 ? "expense" : "expenses"}`)} />
        {isCurrent ? <Stat title="Today" value={totalParts(todayRows).main} sub={withExtra(todayRows, `${todayRows.length} logged`)} /> : <Stat title="Biggest day" {...biggestDay(rows)} />}
        <Stat title="Daily average" value={money(daysSoFar ? Math.round(ngn / daysSoFar) : 0)} sub={isCurrent ? `over ${daysSoFar} days so far` : `over ${daysSoFar} days`} />
        <Stat title={`${month.slice(0, 4)} so far`} value={totalParts(yearRows).main} sub={withExtra(yearRows, `${yearRows.length} expenses this year`)} />
      </div>

      <QuickAdd month={month} categories={categories} people={people} onSaved={onSaved} onPeople={onPeople} />

      <section className={card}>
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3 sm:p-4">
          <label className="relative min-w-0 flex-1 basis-48">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search this month…" aria-label="Search this month" className={cn(fieldClass, "pl-9")} />
          </label>
          <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category" className={cn(fieldClass, "w-auto")}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="none">Uncategorised</option>
          </select>
          <select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Spent on" className={cn(fieldClass, "w-auto")}>
            <option value="">Everyone</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.isSelf ? "Me" : p.name}
              </option>
            ))}
            <option value="none">Not set</option>
          </select>
        </div>

        {!shown.length ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center text-sm text-muted-foreground">
            <Wallet className="size-6" />
            {rows.length ? "Nothing matches those filters." : `Nothing logged for ${monthLabel(month)} yet. Every naira counts, even a bag of water.`}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {[...byDay.entries()].map(([day, list]) => (
              <div key={day}>
                <div className="flex items-baseline justify-between bg-muted/30 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:px-5">
                  <span>{dayLabel(day)}</span>
                  <span className="nums normal-case tracking-normal">{totalText(list)}</span>
                </div>
                <ul>
                  <AnimatePresence initial={false}>
                    {list.map((e) => (
                      <motion.li key={e.id} layout initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                        <ExpenseRow e={e} cat={e.categoryId ? catById.get(e.categoryId) : undefined} person={e.personId ? personById.get(e.personId) : undefined} onOpen={() => onOpen(e)} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function biggestDay(rows: Expense[]) {
  const by = new Map<string, number>();
  for (const e of rows) if (e.currency === "NGN") by.set(e.day, (by.get(e.day) ?? 0) + e.amount);
  const top = [...by.entries()].sort((a, b) => b[1] - a[1])[0];
  return top ? { value: money(top[1]), sub: shortDay(top[0]) } : { value: "–" };
}

function ExpenseRow({ e, cat, person, onOpen }: { e: Expense; cat?: ExpenseCategory; person?: Person; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40 sm:px-5">
      <span style={colorVars(cat?.color)} className={cn("size-2.5 shrink-0 rounded-full", swatchBg)} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{e.item}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {cat?.name ?? "Uncategorised"}
          {person && !person.isSelf && <> · for {person.name}</>}
          {e.note && <> · {e.note}</>}
        </span>
      </span>
      <span className="nums shrink-0 text-sm font-semibold">{money(e.amount, e.currency)}</span>
    </button>
  );
}

function QuickAdd({ month, categories, people, onSaved, onPeople }: { month: string; categories: ExpenseCategory[]; people: Person[]; onSaved: (e: Expense) => void; onPeople: (p: Person[]) => void }) {
  const self = people.find((p) => p.isSelf)?.id ?? "";
  const defaultDay = monthOf(todayKey()) === month ? todayKey() : `${month}-01`;
  const [amount, setAmount] = React.useState("");
  const [item, setItem] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [personId, setPersonId] = React.useState<string | null>(null);
  const [day, setDay] = React.useState<{ month: string; value: string } | null>(null);
  const [currency, setCurrency] = React.useState("NGN");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const amountRef = React.useRef<HTMLInputElement>(null);
  const dayValue = day?.month === month ? day.value : defaultDay;
  const who = personId ?? self;

  const addPerson = async () => {
    const name = window.prompt("Who is this person? (e.g. Mom)")?.trim();
    if (!name) return;
    try {
      const { person } = await api<{ person: Person }>("/people", { method: "POST", json: { name } });
      onPeople([...people, person]);
      setPersonId(person.id);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const value = Number(amount.replace(/[,\s]/g, ""));
    if (!value || value <= 0) return setError("Enter how much you spent.");
    if (!item.trim()) return setError("What did you spend it on?");
    setBusy(true);
    setError("");
    try {
      const { expense } = await api<{ expense: Expense }>("/expenses", {
        method: "POST",
        json: { amount: value, item: item.trim(), day: dayValue, currency, categoryId: categoryId || null, personId: who || null },
      });
      onSaved(expense);
      setAmount("");
      setItem("");
      amountRef.current?.focus();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className={cn(card, "p-4 sm:p-5")}>
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Plus className="size-4 text-accent" /> Log an expense
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,10rem)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,9.5rem)_auto]">
        <div className="flex">
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Currency" className={cn(fieldClass, "w-[4.6rem] shrink-0 rounded-r-none border-r-0 px-2")}>
            {currencies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input ref={amountRef} value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="500" aria-label="Amount" className={cn(fieldClass, "nums min-w-0 rounded-l-none text-base font-semibold")} />
        </div>
        <input value={item} onChange={(e) => setItem(e.target.value)} placeholder="What for? e.g. Bag of water" aria-label="Item" maxLength={160} className={fieldClass} />
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Category" className={fieldClass}>
          <option value="">Category…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={who}
          onChange={(e) => (e.target.value === "__add" ? void addPerson() : setPersonId(e.target.value))}
          aria-label="Spent on"
          className={fieldClass}
        >
          <option value="">For: not set</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              For: {p.isSelf ? "Me" : p.name}
            </option>
          ))}
          <option value="__add">+ Add someone…</option>
        </select>
        <input type="date" value={dayValue} onChange={(e) => setDay({ month, value: e.target.value })} aria-label="Date" className={fieldClass} />
        <button type="submit" disabled={busy} className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </form>
  );
}

// ── Analysis

function Analysis({
  scope,
  month,
  rows: all,
  catById,
  personById,
  onOpen,
  onMonth,
}: {
  scope: Scope;
  month: string;
  rows: Expense[];
  catById: Map<string, ExpenseCategory>;
  personById: Map<string, Person>;
  onOpen: (e: Expense) => void;
  onMonth: (m: string) => void;
}) {
  const used = [...totals(all).keys()].sort((a, b) => (a === "NGN" ? -1 : b === "NGN" ? 1 : a.localeCompare(b)));
  const [picked, setPicked] = React.useState<string | null>(null);
  const currency = picked && used.includes(picked) ? picked : (used[0] ?? "NGN");
  const [catFilter, setCatFilter] = React.useState<string | null>(null);
  const [sort, setSort] = React.useState<"amount" | "date">("amount");
  const fmt = (n: number) => money(n, currency);
  const fmtAxis = (n: number) => compactMoney(n, currency);

  const rows = all.filter((e) => e.currency === currency);
  const total = rows.reduce((n, e) => n + e.amount, 0);
  const period = scope === "month" ? monthLabel(month) : month.slice(0, 4);

  if (!rows.length)
    return (
      <div className={cn(card, "mt-6 flex flex-col items-center gap-2 px-6 py-16 text-center text-sm text-muted-foreground")}>
        <BarChart3 className="size-6" />
        Nothing to analyse for {period} yet. Log some expenses and come back.
      </div>
    );

  // By category, biggest first; colours follow the category, not its rank.
  const byCat = new Map<string, Expense[]>();
  for (const e of rows) byCat.set(e.categoryId ?? "none", [...(byCat.get(e.categoryId ?? "none") ?? []), e]);
  const catData: BarDatum[] = [...byCat.entries()]
    .map(([id, list]) => {
      const c = catById.get(id);
      return { key: id, label: c?.name ?? "Uncategorised", value: list.reduce((n, e) => n + e.amount, 0), note: `${list.length} ${list.length === 1 ? "item" : "items"}`, style: colorVars(c?.color) };
    })
    .sort((a, b) => b.value - a.value);

  const byPerson = new Map<string, number>();
  for (const e of rows) byPerson.set(e.personId ?? "none", (byPerson.get(e.personId ?? "none") ?? 0) + e.amount);
  const personData: BarDatum[] = [...byPerson.entries()]
    .map(([id, value]) => {
      const p = personById.get(id);
      return { key: id, label: p ? (p.isSelf ? "Me" : p.name) : "Not set", value };
    })
    .sort((a, b) => b.value - a.value);

  const time: BarDatum[] =
    scope === "month"
      ? Array.from({ length: daysInMonth(month) }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, "0")}`;
          const list = rows.filter((e) => e.day === day);
          return { key: day, label: `${i + 1} ${shortDay(day).split(" ")[1]}`, value: list.reduce((n, e) => n + e.amount, 0), note: list.length ? `${list.length} ${list.length === 1 ? "item" : "items"}` : undefined };
        })
      : MONTHS.map((m, i) => {
          const key = `${month.slice(0, 4)}-${String(i + 1).padStart(2, "0")}`;
          const list = rows.filter((e) => monthOf(e.day) === key);
          return { key, label: `${m} ${month.slice(0, 4)}`, value: list.reduce((n, e) => n + e.amount, 0), note: list.length ? `${list.length} expenses · click to open` : undefined };
        });
  const active = time.filter((t) => t.value > 0).length;
  const biggest = [...rows].sort((a, b) => b.amount - a.amount)[0]!;
  const topCat = catData[0]!;

  const tableRows = rows
    .filter((e) => !catFilter || (e.categoryId ?? "none") === catFilter)
    .sort((a, b) => (sort === "amount" ? b.amount - a.amount : b.day.localeCompare(a.day)));

  return (
    <div className="mt-6 space-y-6">
      {used.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Currency:</span>
          {used.map((c) => (
            <button key={c} type="button" onClick={() => setPicked(c)} aria-pressed={c === currency} className={cn("rounded-md border px-2.5 py-1 font-medium", c === currency ? "border-accent text-accent" : "border-border text-muted-foreground hover:text-foreground")}>
              {c}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat big title={`Total, ${period}`} value={fmt(total)} sub={`${rows.length} expenses`} />
        <Stat title={scope === "month" ? "Daily average" : "Monthly average"} value={fmt(Math.round(total / (scope === "month" ? daysInMonth(month) : 12)))} sub={`spent on ${active} ${scope === "month" ? "days" : "months"}`} />
        <Stat title="Top category" value={topCat.label} sub={`${fmt(topCat.value)} · ${Math.round((topCat.value / total) * 100)}%`} />
        <Stat title="Biggest expense" value={fmt(biggest.amount)} sub={`${biggest.item} · ${shortDay(biggest.day)}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <section className={cn(card, "p-5")}>
          <h3 className="font-semibold">Where it went</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">By category. Click one to list its items below.</p>
          <div className="mt-4">
            <BarList data={catData} format={fmt} swatch barClass={swatchBg} selected={catFilter} onSelect={(k) => setCatFilter((f) => (f === k ? null : k))} />
          </div>
        </section>
        <div className="space-y-6">
          <section className={cn(card, "p-5")}>
            <h3 className="font-semibold">{scope === "month" ? "Day by day" : "Month by month"}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{scope === "month" ? "Hover a day to see what you spent." : "Click a month to open it."}</p>
            <div className="mt-5">
              <ColumnChart data={time} format={fmt} formatAxis={fmtAxis} tickEvery={scope === "month" ? 5 : 1} highlight={scope === "year" ? month : undefined} onSelect={scope === "year" ? onMonth : undefined} />
            </div>
          </section>
          <section className={cn(card, "p-5")}>
            <h3 className="font-semibold">Who it was for</h3>
            <div className="mt-3">
              <BarList data={personData} format={fmt} />
            </div>
          </section>
        </div>
      </div>

      <section className={card}>
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
          <h3 className="font-semibold">Every expense</h3>
          {catFilter && (
            <button type="button" onClick={() => setCatFilter(null)} style={colorVars(catById.get(catFilter)?.color)} className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-medium">
              <span className={cn("size-2 rounded-full", swatchBg)} /> {catById.get(catFilter)?.name ?? "Uncategorised"} <X className="size-3" />
            </button>
          )}
          <div className="ml-auto flex rounded-lg border border-border p-0.5 text-xs">
            {(["amount", "date"] as const).map((s) => (
              <button key={s} type="button" onClick={() => setSort(s)} aria-pressed={sort === s} className={cn("rounded-md px-2.5 py-1 font-medium", sort === s ? "bg-muted text-foreground" : "text-muted-foreground")}>
                {s === "amount" ? "Biggest first" : "Newest first"}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="px-5 py-2.5 font-medium">Date</th>
                <th className="px-3 py-2.5 font-medium">Item</th>
                <th className="px-3 py-2.5 font-medium">Category</th>
                <th className="px-3 py-2.5 font-medium">For</th>
                <th className="px-5 py-2.5 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tableRows.slice(0, 300).map((e) => {
                const c = e.categoryId ? catById.get(e.categoryId) : undefined;
                const p = e.personId ? personById.get(e.personId) : undefined;
                return (
                  <tr key={e.id} onClick={() => onOpen(e)} className="cursor-pointer hover:bg-muted/40">
                    <td className="nums whitespace-nowrap px-5 py-2.5 text-muted-foreground">{shortDay(e.day)}</td>
                    <td className="max-w-[14rem] truncate px-3 py-2.5 font-medium">{e.item}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span style={colorVars(c?.color)} className="inline-flex items-center gap-1.5">
                        <span className={cn("size-2 rounded-full", swatchBg)} /> {c?.name ?? "Uncategorised"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">{p ? (p.isSelf ? "Me" : p.name) : "–"}</td>
                    <td className="nums whitespace-nowrap px-5 py-2.5 text-right font-semibold">{fmt(e.amount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {tableRows.length > 300 && <p className="px-5 py-3 text-xs text-muted-foreground">Showing the first 300 of {tableRows.length}.</p>}
        </div>
      </section>
    </div>
  );
}

// ── Edit

function EditExpense({
  expense: e,
  categories,
  people,
  onClose,
  onSaved,
  onDeleted,
}: {
  expense: Expense;
  categories: ExpenseCategory[];
  people: Person[];
  onClose: () => void;
  onSaved: (e: Expense) => void;
  onDeleted: () => void;
}) {
  const [f, setF] = React.useState({ item: e.item, amount: String(e.amount), currency: e.currency, categoryId: e.categoryId ?? "", personId: e.personId ?? "", day: e.day, note: e.note ?? "" });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const set = (k: keyof typeof f) => (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: ev.target.value }));

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { expense } = await api<{ expense: Expense }>(`/expenses/${e.id}`, {
        method: "PATCH",
        json: { item: f.item, amount: Number(f.amount.replace(/[,\s]/g, "")), currency: f.currency, categoryId: f.categoryId || null, personId: f.personId || null, day: f.day, note: f.note },
      });
      onSaved(expense);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!window.confirm(`Delete "${e.item}"?`)) return;
    try {
      await api(`/expenses/${e.id}`, { method: "DELETE" });
      onDeleted();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <label className="block">
        <span className={label}>Item</span>
        <input value={f.item} onChange={set("item")} required maxLength={160} className={cn(fieldClass, "mt-1.5")} />
      </label>
      <div className="grid grid-cols-[6rem_1fr] gap-3">
        <label className="block">
          <span className={label}>Currency</span>
          <select value={f.currency} onChange={set("currency")} className={cn(fieldClass, "mt-1.5")}>
            {currencies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={label}>Amount</span>
          <input value={f.amount} onChange={set("amount")} inputMode="decimal" required className={cn(fieldClass, "nums mt-1.5 font-semibold")} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className={label}>Category</span>
          <select value={f.categoryId} onChange={set("categoryId")} className={cn(fieldClass, "mt-1.5")}>
            <option value="">Uncategorised</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={label}>For</span>
          <select value={f.personId} onChange={set("personId")} className={cn(fieldClass, "mt-1.5")}>
            <option value="">Not set</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.isSelf ? "Me" : p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={label}>Date</span>
          <input type="date" value={f.day} onChange={set("day")} required className={cn(fieldClass, "mt-1.5")} />
        </label>
      </div>
      <label className="block">
        <span className={label}>Note</span>
        <textarea value={f.note} onChange={set("note")} rows={2} maxLength={2000} placeholder="Optional" className={cn(fieldClass, "mt-1.5 resize-y")} />
      </label>
      <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 text-sm text-destructive hover:underline">
        <Trash2 className="size-4" /> Delete expense
      </button>
      <FormActions busy={busy} label="Save" onCancel={onClose} error={error} />
    </form>
  );
}

// ── Categories

function ManageCategories({ categories, onChange }: { categories: ExpenseCategory[]; onChange: (c: ExpenseCategory[]) => void }) {
  const [name, setName] = React.useState("");
  const [error, setError] = React.useState("");

  const update = async (c: ExpenseCategory, json: Partial<ExpenseCategory>) => {
    setError("");
    try {
      const { category } = await api<{ category: ExpenseCategory }>(`/expense-categories/${c.id}`, { method: "PATCH", json });
      onChange(categories.map((x) => (x.id === c.id ? category : x)));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const remove = async (c: ExpenseCategory) => {
    if (!window.confirm(`Delete "${c.name}"? Its expenses stay, as uncategorised.`)) return;
    await api(`/expense-categories/${c.id}`, { method: "DELETE" }).then(() => onChange(categories.filter((x) => x.id !== c.id)), (e: Error) => setError(e.message));
  };
  const add = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!name.trim()) return;
    setError("");
    try {
      const { category } = await api<{ category: ExpenseCategory }>("/expense-categories", { method: "POST", json: { name: name.trim() } });
      onChange([...categories, category]);
      setName("");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div>
      <ul className="space-y-2">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center gap-2">
            <select
              value={c.color}
              onChange={(e) => void update(c, { color: e.target.value })}
              aria-label={`Colour for ${c.name}`}
              style={colorVars(c.color)}
              className="size-9 shrink-0 cursor-pointer appearance-none rounded-lg border-4 border-card bg-[var(--c-light)] text-transparent outline outline-1 outline-border dark:bg-[var(--c-dark)]"
            >
              {colorNames.map((n) => (
                <option key={n} value={n} className="bg-card text-foreground">
                  {n}
                </option>
              ))}
            </select>
            <input
              defaultValue={c.name}
              aria-label="Category name"
              maxLength={40}
              onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== c.name && void update(c, { name: e.target.value.trim() })}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), e.currentTarget.blur())}
              className={fieldClass}
            />
            <button type="button" onClick={() => void remove(c)} aria-label={`Delete ${c.name}`} className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive">
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-4 flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category, e.g. School fees" maxLength={40} className={fieldClass} />
        <button type="submit" className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90">
          <Plus className="size-4" /> Add
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </div>
  );
}
