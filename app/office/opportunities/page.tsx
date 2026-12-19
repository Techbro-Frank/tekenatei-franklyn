"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { CalendarClock, CalendarDays, ChevronLeft, ChevronRight, Compass, FileUp, Flag, ListOrdered, Loader2, Plus, Search, SlidersHorizontal } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useOpenParam } from "@/lib/use-open-param";
import { colorVars, swatchBg } from "@/lib/expenses";
import {
  addDays,
  countdown,
  dateStatusLabel,
  fitLabel,
  fits,
  fmtDay,
  fmtRange,
  fromKey,
  groupOf,
  groups,
  isClosed,
  keyDate,
  keyOf,
  rowsFromCsv,
  runsOn,
  statusLabel,
  statuses,
  todayKey,
  yes,
  type DateStatus,
  type Fit,
  type GroupId,
  type Opportunity,
  type OppStatus,
} from "@/lib/opportunities";
import { Modal, FormActions, fieldClass } from "@/components/office/modal";
import { OpportunityPanel } from "@/components/office/opportunity-panel";

type View = "calendar" | "upcoming" | "undated";
const card = "rounded-2xl border border-border bg-card";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface Filters {
  q: string;
  groups: GroupId[];
  fit: Fit | "";
  status: OppStatus | "open" | "";
  graduates: boolean;
  students: boolean;
  nigeria: boolean;
}
const noFilters: Filters = { q: "", groups: [], fit: "", status: "open", graduates: false, students: false, nigeria: false };

export default function OpportunitiesPage() {
  const [items, setItems] = React.useState<Opportunity[] | null>(null);
  const [error, setError] = React.useState("");
  const [view, setView] = React.useState<View>("calendar");
  const [month, setMonth] = React.useState(() => todayKey().slice(0, 7));
  const [day, setDay] = React.useState<string | null>(null);
  const [f, setF] = React.useState<Filters>(noFilters);
  const [showFilters, setShowFilters] = React.useState(false);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState<Opportunity | "new" | null>(null);
  const [importing, setImporting] = React.useState(false);

  const load = React.useCallback(() => api<{ opportunities: Opportunity[] }>("/opportunities").then((r) => setItems(r.opportunities), (e: Error) => setError(e.message)), []);
  React.useEffect(() => {
    void load();
  }, [load]);
  useOpenParam(items, (id) => {
    const found = items?.find((o) => o.id === id);
    if (found) setOpenId(found.id);
    return !!found;
  });

  const put = (o: Opportunity) => setItems((xs) => (xs?.some((x) => x.id === o.id) ? xs.map((x) => (x.id === o.id ? o : x)) : [...(xs ?? []), o]));

  if (!items) return error ? <p className={cn(card, "p-6 text-sm text-muted-foreground")}>{error}</p> : <Loader2 className="mx-auto mt-10 size-5 animate-spin text-muted-foreground" />;

  const today = todayKey();
  const in30 = addDays(today, 30);
  const shown = items.filter((o) => {
    if (f.q && !`${o.name} ${o.organiser ?? ""} ${o.location ?? ""} ${o.category} ${o.description ?? ""}`.toLowerCase().includes(f.q.toLowerCase())) return false;
    if (f.groups.length && !f.groups.includes(groupOf(o.category).id)) return false;
    if (f.fit && o.fit !== f.fit) return false;
    if (f.status === "open" && isClosed(o)) return false;
    if (f.status && f.status !== "open" && o.status !== f.status) return false;
    if (f.graduates && !yes(o.graduates)) return false;
    if (f.students && !yes(o.students)) return false;
    if (f.nigeria && !(o.region && !/^no/i.test(o.region))) return false;
    return true;
  });
  const open = items.filter((o) => !isClosed(o));
  const deadlines = open.filter((o) => o.deadline && o.deadline >= today && o.deadline <= in30);
  const events = open.filter((o) => o.startDate && o.startDate >= today && o.startDate <= in30);
  const active = items.filter((o) => ["interested", "preparing", "applied", "registered"].includes(o.status));
  const strong = open.filter((o) => o.fit === "very_high" || o.fit === "high");
  const filtered = JSON.stringify(f) !== JSON.stringify(noFilters);
  const selected = items.find((o) => o.id === openId) ?? null;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Plan</p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Opportunities</h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">Events, scholarships, grants, pitches and fellowships worth your time, with every deadline in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setImporting(true)} className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm font-medium hover:bg-muted">
            <FileUp className="size-4" /> Import sheet
          </button>
          <button type="button" onClick={() => setEditing("new")} className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90">
            <Plus className="size-4" /> Add
          </button>
        </div>
      </div>

      {/* At a glance */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile title="Deadlines in 30 days" value={deadlines.length} sub={deadlines.sort((a, b) => a.deadline!.localeCompare(b.deadline!))[0] ? `Next: ${deadlines[0]!.name} · ${countdown(deadlines[0]!.deadline!)}` : "None coming up"} accent onClick={() => setView("upcoming")} />
        <Tile title="Events in 30 days" value={events.length} sub={events.sort((a, b) => a.startDate!.localeCompare(b.startDate!))[0] ? `Next: ${events[0]!.name}` : "None coming up"} onClick={() => setView("upcoming")} />
        <Tile title="In progress" value={active.length} sub="Interested, preparing, applied or registered" onClick={() => setF({ ...noFilters, status: "applied" })} />
        <Tile title="Strong fits still open" value={strong.length} sub="Very high or high fit" onClick={() => setF({ ...noFilters, fit: "very_high" })} />
      </div>

      {/* View + filters */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-border bg-card p-1" role="tablist" aria-label="View">
          {(
            [
              ["calendar", "Calendar", CalendarDays],
              ["upcoming", "Upcoming", ListOrdered],
              ["undated", "Undated", Compass],
            ] as const
          ).map(([v, label, Icon]) => (
            <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cn("relative flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium", view === v ? "text-accent-foreground" : "text-muted-foreground hover:text-foreground")}>
              {view === v && <motion.span layoutId="opp-view" className="absolute inset-0 rounded-md bg-accent" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <Icon className="relative size-4" />
              <span className="relative">{label}</span>
            </button>
          ))}
        </div>
        <label className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Search opportunities…" aria-label="Search opportunities" className={cn(fieldClass, "pl-9")} />
        </label>
        <button type="button" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} className={cn("flex items-center gap-1.5 rounded-lg border px-3 py-2.5 text-sm font-medium", filtered ? "border-accent text-accent" : "border-border text-muted-foreground hover:text-foreground")}>
          <SlidersHorizontal className="size-4" /> Filters{filtered && " on"}
        </button>
      </div>

      {showFilters && (
        <div className={cn(card, "mt-3 space-y-3 p-4")}>
          <div className="flex flex-wrap gap-1.5">
            {groups.map((g) => {
              const on = f.groups.includes(g.id);
              return (
                <button key={g.id} type="button" style={colorVars(g.color)} onClick={() => setF({ ...f, groups: on ? f.groups.filter((x) => x !== g.id) : [...f.groups, g.id] })} aria-pressed={on} className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium", on ? "border-foreground/40 bg-muted text-foreground" : "border-border text-muted-foreground hover:text-foreground")}>
                  <span className={cn("size-2 rounded-full", swatchBg)} /> {g.label}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <select value={f.fit} onChange={(e) => setF({ ...f, fit: e.target.value as Fit | "" })} aria-label="Fit" className={cn(fieldClass, "w-auto")}>
              <option value="">Any fit</option>
              {fits.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label} fit
                </option>
              ))}
            </select>
            <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as Filters["status"] })} aria-label="Status" className={cn(fieldClass, "w-auto")}>
              <option value="open">Still open to me</option>
              <option value="">Everything</option>
              {statuses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            {(
              [
                ["graduates", "Graduates / NYSC can apply"],
                ["students", "Students can apply"],
                ["nigeria", "Nigeria / Niger Delta"],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
                <input type="checkbox" checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} className="size-4 accent-[var(--accent)]" /> {label}
              </label>
            ))}
            {filtered && (
              <button type="button" onClick={() => setF(noFilters)} className="ml-auto text-sm font-medium text-accent hover:underline">
                Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mt-6">
        {view === "calendar" ? (
          <CalendarView items={shown} month={month} setMonth={setMonth} day={day} setDay={setDay} onOpen={setOpenId} />
        ) : view === "upcoming" ? (
          <Upcoming items={shown} onOpen={setOpenId} />
        ) : (
          <Undated items={shown} onOpen={setOpenId} />
        )}
      </div>

      <OpportunityPanel
        item={selected}
        onClose={() => setOpenId(null)}
        onChange={put}
        onEdit={(o) => setEditing(o)}
        onCreated={(o) => {
          put(o);
          setOpenId(o.id);
        }}
        onDeleted={(id) => {
          setItems((xs) => xs?.filter((x) => x.id !== id) ?? null);
          setOpenId(null);
        }}
      />
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "Add an opportunity" : "Edit opportunity"} wide>
        {editing && (
          <OpportunityForm
            key={editing === "new" ? "new" : editing.id}
            initial={editing === "new" ? null : editing}
            onClose={() => setEditing(null)}
            onSaved={(o) => {
              put(o);
              setEditing(null);
              setOpenId(o.id);
            }}
          />
        )}
      </Modal>
      <Modal open={importing} onClose={() => setImporting(false)} title="Import a research sheet">
        <ImportSheet
          onDone={() => {
            void load();
          }}
          onClose={() => setImporting(false)}
        />
      </Modal>
    </div>
  );
}

function Tile({ title, value, sub, accent, onClick }: { title: string; value: number; sub: string; accent?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn(card, "p-4 text-left transition-colors hover:border-[color-mix(in_oklab,var(--accent)_40%,var(--border))] sm:p-5")}>
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <p className={cn("nums mt-1.5 font-display text-2xl font-semibold sm:text-3xl", accent && "text-accent")}>{value}</p>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{sub}</p>
    </button>
  );
}

// ── Calendar

interface DayEntry {
  o: Opportunity;
  deadline: boolean;
}

function entriesOn(items: Opportunity[], d: string): DayEntry[] {
  const out: DayEntry[] = [];
  for (const o of items) {
    if (o.deadline === d) out.push({ o, deadline: true });
    if (runsOn(o, d)) out.push({ o, deadline: false });
  }
  return out.sort((a, b) => Number(b.deadline) - Number(a.deadline) || a.o.name.localeCompare(b.o.name));
}

function CalendarView({ items, month, setMonth, day, setDay, onOpen }: { items: Opportunity[]; month: string; setMonth: (m: string) => void; day: string | null; setDay: (d: string | null) => void; onOpen: (id: string) => void }) {
  const today = todayKey();
  const first = fromKey(`${month}-01`);
  const startPad = (first.getDay() + 6) % 7;
  const gridStart = keyOf(new Date(first.getFullYear(), first.getMonth(), 1 - startPad));
  const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((startPad + daysIn) / 7);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));
  const shift = (n: number) => {
    const d = new Date(first.getFullYear(), first.getMonth() + n, 1);
    setMonth(keyOf(d).slice(0, 7));
    setDay(null);
  };
  const inMonth = (d: string) => d.slice(0, 7) === month;
  const monthItems = cells.filter(inMonth).flatMap((d) => entriesOn(items, d).map((e) => e.o.id));
  const picked = day && inMonth(day) ? day : inMonth(today) ? today : null;
  const pickedEntries = picked ? entriesOn(items, picked) : [];
  const monthList = [...new Set(monthItems)].map((id) => items.find((o) => o.id === id)!);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
      <section className={cn(card, "overflow-hidden")}>
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <h3 className="flex-1 font-display text-lg font-semibold">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h3>
          {month !== today.slice(0, 7) && (
            <button type="button" onClick={() => (setMonth(today.slice(0, 7)), setDay(null))} className="rounded-md px-2.5 py-1.5 text-sm font-medium text-accent hover:underline">
              Today
            </button>
          )}
          <button type="button" aria-label="Previous month" onClick={() => shift(-1)} className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" aria-label="Next month" onClick={() => shift(1)} className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 border-b border-border text-center text-[0.7rem] font-medium uppercase tracking-wider text-muted-foreground">
          {WEEKDAYS.map((w) => (
            <span key={w} className="py-2">
              <span className="sm:hidden">{w[0]}</span>
              <span className="hidden sm:inline">{w}</span>
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d, i) => {
            const entries = entriesOn(items, d);
            const isToday = d === today;
            return (
              <div
                key={d}
                role="button"
                tabIndex={0}
                onClick={() => setDay(d)}
                onKeyDown={(e) => e.key === "Enter" && setDay(d)}
                aria-label={`${fmtDay(d, true)}: ${entries.length} items`}
                className={cn(
                  "min-h-14 cursor-pointer border-border p-1 text-left transition-colors sm:min-h-28 sm:p-1.5",
                  i % 7 !== 6 && "border-r",
                  i < cells.length - 7 && "border-b",
                  !inMonth(d) && "bg-muted/25 text-muted-foreground/60",
                  picked === d && "bg-[color-mix(in_oklab,var(--accent)_10%,transparent)]",
                  "hover:bg-muted/40",
                )}
              >
                <span className={cn("nums flex size-6 items-center justify-center rounded-full text-xs font-medium", isToday && "bg-accent font-semibold text-accent-foreground")}>{fromKey(d).getDate()}</span>
                {/* Small screens: dots */}
                <span className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                  {entries.slice(0, 6).map((e, j) => (
                    <span key={j} style={colorVars(groupOf(e.o.category).color)} className={cn("size-1.5 rounded-full", e.deadline ? "ring-1 ring-destructive" : "", swatchBg)} />
                  ))}
                </span>
                {/* Larger screens: chips */}
                <span className="mt-1 hidden space-y-0.5 sm:block">
                  {entries.slice(0, 3).map((e) => (
                    <button
                      key={`${e.o.id}-${e.deadline}`}
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onOpen(e.o.id);
                      }}
                      title={`${e.deadline ? "Deadline: " : ""}${e.o.name}`}
                      style={colorVars(groupOf(e.o.category).color)}
                      className={cn(
                        "flex w-full items-center gap-1 truncate rounded px-1 py-0.5 text-left text-[0.7rem] font-medium leading-tight",
                        e.deadline ? "border border-dashed border-destructive/60 text-foreground" : "bg-muted/70 text-foreground hover:bg-muted",
                      )}
                    >
                      {e.deadline ? <Flag className="size-2.5 shrink-0 text-destructive" /> : <span className={cn("size-1.5 shrink-0 rounded-full", swatchBg)} />}
                      <span className="truncate">{e.o.name}</span>
                    </button>
                  ))}
                  {entries.length > 3 && <span className="block px-1 text-[0.7rem] text-muted-foreground">+{entries.length - 3} more</span>}
                </span>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Flag className="size-3 text-destructive" /> Application deadline
          </span>
          {groups.map((g) => (
            <span key={g.id} style={colorVars(g.color)} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", swatchBg)} /> {g.label}
            </span>
          ))}
        </div>
      </section>

      <aside className={cn(card, "h-fit p-4")}>
        {picked ? (
          <>
            <h3 className="font-semibold">{fromKey(picked).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</h3>
            {pickedEntries.length ? (
              <ul className="mt-3 space-y-2">
                {pickedEntries.map((e) => (
                  <li key={`${e.o.id}-${e.deadline}`}>
                    <Row o={e.o} note={e.deadline ? "Application deadline" : fmtRange(e.o.startDate, e.o.endDate) ?? undefined} onOpen={onOpen} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Nothing on this day.</p>
            )}
          </>
        ) : null}
        <h3 className={cn("font-semibold", picked && "mt-6 border-t border-border pt-4")}>This month ({monthList.length})</h3>
        {monthList.length ? (
          <ul className="mt-3 space-y-2">
            {monthList.map((o) => (
              <li key={o.id}>
                <Row o={o} note={o.deadline?.slice(0, 7) === month ? `Deadline ${fmtDay(o.deadline)}` : (fmtRange(o.startDate, o.endDate) ?? undefined)} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Nothing dated this month. Check &ldquo;Undated&rdquo; for rolling programmes.</p>
        )}
      </aside>
    </div>
  );
}

function Row({ o, note, onOpen }: { o: Opportunity; note?: string; onOpen: (id: string) => void }) {
  const g = groupOf(o.category);
  return (
    <button type="button" onClick={() => onOpen(o.id)} className="flex w-full items-start gap-2.5 rounded-lg p-2 text-left hover:bg-muted/60">
      <span style={colorVars(g.color)} className={cn("mt-1.5 size-2 shrink-0 rounded-full", swatchBg)} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium leading-snug">{o.name}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {note ? `${note} · ` : ""}
          {g.label}
          {o.status !== "not_started" ? ` · ${statusLabel(o.status)}` : ""}
        </span>
      </span>
    </button>
  );
}

// ── Upcoming

function Upcoming({ items, onOpen }: { items: Opportunity[]; onOpen: (id: string) => void }) {
  const [past, setPast] = React.useState(false);
  const today = todayKey();
  const dated = items
    .map((o) => ({ o, at: keyDate(o, today) }))
    .filter((x): x is { o: Opportunity; at: string } => !!x.at && (past || x.at >= today || (!!x.o.endDate && x.o.endDate >= today)))
    .sort((a, b) => a.at.localeCompare(b.at));
  const byMonth = new Map<string, typeof dated>();
  for (const x of dated) byMonth.set(x.at.slice(0, 7), [...(byMonth.get(x.at.slice(0, 7)) ?? []), x]);

  return (
    <div className="space-y-6">
      <label className="flex w-fit items-center gap-2 text-sm text-muted-foreground">
        <input type="checkbox" checked={past} onChange={(e) => setPast(e.target.checked)} className="size-4 accent-[var(--accent)]" /> Show past ones too
      </label>
      {!dated.length && <p className={cn(card, "p-8 text-center text-sm text-muted-foreground")}>Nothing dated matches. Try clearing the filters.</p>}
      {[...byMonth.entries()].map(([m, list]) => (
        <section key={m}>
          <h3 className="mb-2 font-display text-lg font-semibold">{fromKey(`${m}-01`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h3>
          <ul className={cn(card, "divide-y divide-border")}>
            {list.map(({ o, at }) => {
              const g = groupOf(o.category);
              const isDeadline = o.deadline === at;
              const d = fromKey(at);
              return (
                <li key={o.id}>
                  <button type="button" onClick={() => onOpen(o.id)} className="flex w-full items-center gap-4 p-4 text-left hover:bg-muted/40">
                    <span className={cn("flex w-14 shrink-0 flex-col items-center rounded-lg border py-1.5", isDeadline ? "border-destructive/50" : "border-border")}>
                      <span className="text-[0.65rem] font-semibold uppercase text-muted-foreground">{d.toLocaleDateString("en-GB", { month: "short" })}</span>
                      <span className="nums font-display text-xl font-semibold leading-none">{d.getDate()}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium leading-snug">{o.name}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        <span style={colorVars(g.color)} className="inline-flex items-center gap-1">
                          <span className={cn("size-2 rounded-full", swatchBg)} /> {g.label}
                        </span>
                        {isDeadline ? (
                          <span className="inline-flex items-center gap-1 font-medium text-destructive">
                            <CalendarClock className="size-3" /> Deadline {countdown(at)}
                          </span>
                        ) : (
                          <span>{fmtRange(o.startDate, o.endDate)}</span>
                        )}
                        {o.location && <span className="truncate">· {o.location}</span>}
                      </span>
                    </span>
                    <span className="hidden shrink-0 flex-col items-end gap-1 text-xs sm:flex">
                      <span className="rounded-full border border-border px-2 py-0.5 font-medium">{fitLabel(o.fit)} fit</span>
                      {o.status !== "not_started" && <span className="text-accent">{statusLabel(o.status)}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

// ── No fixed date

function Undated({ items, onOpen }: { items: Opportunity[]; onOpen: (id: string) => void }) {
  const undated = items.filter((o) => !o.startDate && !o.deadline);
  return (
    <div>
      <p className="mb-4 max-w-2xl text-sm text-muted-foreground">Rolling programmes and ones whose next call isn&rsquo;t out yet. Each says when to watch for it.</p>
      {!undated.length && <p className={cn(card, "p-8 text-center text-sm text-muted-foreground")}>Everything here has a date.</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {undated.map((o) => {
          const g = groupOf(o.category);
          return (
            <button key={o.id} type="button" onClick={() => onOpen(o.id)} className={cn(card, "flex flex-col p-4 text-left transition-colors hover:border-[color-mix(in_oklab,var(--accent)_40%,var(--border))]")}>
              <span style={colorVars(g.color)} className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <span className={cn("size-2 rounded-full", swatchBg)} /> {g.label} · {dateStatusLabel[o.dateStatus as DateStatus]}
              </span>
              <span className="mt-2 font-medium leading-snug">{o.name}</span>
              {o.benefit && <span className="mt-1 line-clamp-2 text-xs text-muted-foreground">{o.benefit}</span>}
              {o.nextAction && <span className="mt-3 border-t border-border pt-3 text-xs">{o.nextAction}</span>}
              <span className="mt-auto flex items-center gap-2 pt-3 text-xs">
                <span className="rounded-full border border-border px-2 py-0.5 font-medium">{fitLabel(o.fit)} fit</span>
                {o.status !== "not_started" && <span className="text-accent">{statusLabel(o.status)}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Import

function ImportSheet({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [parsed, setParsed] = React.useState<{ rows: Record<string, string | null>[]; unknown: string[] } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState("");
  const [error, setError] = React.useState("");

  const read = async (file: File | undefined) => {
    if (!file) return;
    setResult("");
    setError("");
    const out = rowsFromCsv(await file.text());
    if (!out.rows.length) setError("No rows found. The first line must be the column names, with at least a Name column.");
    setParsed(out);
  };
  const submit = async () => {
    if (!parsed?.rows.length) return;
    setBusy(true);
    setError("");
    try {
      const r = await api<{ added: number; updated: number }>("/opportunities/import", { method: "POST", json: { rows: parsed.rows } });
      setResult(`Done: ${r.added} added, ${r.updated} updated. Your statuses and notes were kept.`);
      setParsed(null);
      onDone();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 text-sm">
      <p className="text-muted-foreground">
        Choose a CSV exported from your research spreadsheet (File → Download → CSV). Columns are matched by name: Name, Category, Start date, End date, Application deadline, Eligibility, Fit for me, Next action, Official link and the rest. Rows already here are updated, not duplicated.
      </p>
      <input type="file" accept=".csv,text/csv" onChange={(e) => void read(e.target.files?.[0])} className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-2 file:font-medium" />
      {parsed && !!parsed.rows.length && (
        <div className="rounded-lg border border-border p-3">
          <p className="font-medium">{parsed.rows.length} rows ready to import</p>
          <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-xs text-muted-foreground">
            {parsed.rows.slice(0, 50).map((r, i) => (
              <li key={i}>
                {r.name} {r.deadline ? `· deadline ${r.deadline}` : r.startDate ? `· ${r.startDate}` : "· no date"}
              </li>
            ))}
          </ul>
          {!!parsed.unknown.length && <p className="mt-2 text-xs text-muted-foreground">Ignored columns: {parsed.unknown.join(", ")}</p>}
        </div>
      )}
      {result && <p className="text-success">{result}</p>}
      {error && <p className="text-destructive">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-md px-4 py-2.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
          Close
        </button>
        <button type="button" onClick={() => void submit()} disabled={busy || !parsed?.rows.length} className="flex items-center gap-1.5 rounded-md bg-primary px-4 py-2.5 font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">
          {busy && <Loader2 className="size-4 animate-spin" />} Import
        </button>
      </div>
    </div>
  );
}

// ── Add / edit

const TEXT_FIELDS: [keyof Opportunity, string, number][] = [
  ["description", "What it is", 3],
  ["benefit", "Prize, funding or benefit", 2],
  ["cost", "Cost to attend", 1],
  ["eligibility", "Eligibility (key rules)", 3],
  ["fitNote", "Why it fits / watch-outs", 2],
  ["projectIdeas", "Project ideas to bring", 2],
  ["nextAction", "Next action", 2],
];

function OpportunityForm({ initial, onClose, onSaved }: { initial: Opportunity | null; onClose: () => void; onSaved: (o: Opportunity) => void }) {
  const blank = { name: "", category: "Event: Tech", type: "", organiser: "", location: "", startDate: "", endDate: "", deadline: "", dateStatus: "confirmed", description: "", benefit: "", cost: "", eligibility: "", students: "", graduates: "", region: "", fit: "medium", fitNote: "", projectIdeas: "", nextAction: "", link: "", code: "" };
  const [f, setF] = React.useState<Record<string, string>>(() => (initial ? Object.fromEntries(Object.keys(blank).map((k) => [k, String(initial[k as keyof Opportunity] ?? "")])) : blank));
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const label = "text-xs font-medium text-muted-foreground";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const json = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() === "" ? null : v.trim()]));
    try {
      const { opportunity } = initial
        ? await api<{ opportunity: Opportunity }>(`/opportunities/${initial.id}`, { method: "PATCH", json })
        : await api<{ opportunity: Opportunity }>("/opportunities", { method: "POST", json });
      onSaved(opportunity);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block">
        <span className={label}>Name</span>
        <input value={f.name} onChange={set("name")} required maxLength={300} className={cn(fieldClass, "mt-1.5 text-base font-medium")} />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className={label}>Category</span>
          <input value={f.category} onChange={set("category")} list="opp-categories" maxLength={80} className={cn(fieldClass, "mt-1.5")} />
          <datalist id="opp-categories">
            {["Scholarship (Master's)", "Grant & Pitch", "Fellowship & Leadership Programme", "Hackathon", "Event: Tech", "Event: Fintech", "Event: Oil & Gas", "Event: Real Estate", "Event: Hospitality", "Event: Leadership & Economy", "Event: Legal", "Event: Medical", "Event: Defence & Security", "Event: Digital Media"].map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label className="block">
          <span className={label}>Type</span>
          <input value={f.type} onChange={set("type")} placeholder="Conference, scholarship…" className={cn(fieldClass, "mt-1.5")} />
        </label>
        <label className="block">
          <span className={label}>Organiser</span>
          <input value={f.organiser} onChange={set("organiser")} className={cn(fieldClass, "mt-1.5")} />
        </label>
      </div>
      <label className="block">
        <span className={label}>Location</span>
        <input value={f.location} onChange={set("location")} className={cn(fieldClass, "mt-1.5")} />
      </label>
      <div className="grid gap-3 sm:grid-cols-4">
        {(
          [
            ["startDate", "Starts"],
            ["endDate", "Ends"],
            ["deadline", "Application deadline"],
          ] as const
        ).map(([k, l]) => (
          <label key={k} className="block">
            <span className={label}>{l}</span>
            <input type="date" value={f[k]} onChange={set(k)} className={cn(fieldClass, "mt-1.5")} />
          </label>
        ))}
        <label className="block">
          <span className={label}>Dates are</span>
          <select value={f.dateStatus} onChange={set("dateStatus")} className={cn(fieldClass, "mt-1.5")}>
            {Object.entries(dateStatusLabel).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="block">
          <span className={label}>Fit for me</span>
          <select value={f.fit} onChange={set("fit")} className={cn(fieldClass, "mt-1.5")}>
            {fits.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
        </label>
        {(
          [
            ["students", "Students can apply?"],
            ["graduates", "Graduates / NYSC?"],
            ["region", "Nigeria / Niger Delta?"],
          ] as const
        ).map(([k, l]) => (
          <label key={k} className="block">
            <span className={label}>{l}</span>
            <input value={f[k]} onChange={set(k)} placeholder="Yes / No / Check" className={cn(fieldClass, "mt-1.5")} />
          </label>
        ))}
      </div>
      {TEXT_FIELDS.map(([k, l, rows]) => (
        <label key={k} className="block">
          <span className={label}>{l}</span>
          <textarea value={f[k]} onChange={set(k)} rows={rows} className={cn(fieldClass, "mt-1.5 resize-y")} />
        </label>
      ))}
      <label className="block">
        <span className={label}>Official link</span>
        <input type="url" value={f.link} onChange={set("link")} placeholder="https://" className={cn(fieldClass, "mt-1.5")} />
      </label>
      <FormActions busy={busy} label={initial ? "Save" : "Add"} onCancel={onClose} error={error} />
    </form>
  );
}
