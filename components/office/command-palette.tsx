"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BookMarked,
  CalendarDays,
  CornerDownLeft,
  FileText,
  Folder,
  FolderKanban,
  ListChecks,
  Loader2,
  Mail,
  Search,
  ShoppingBag,
  Target,
  Wallet,
  Compass,
  type LucideIcon,
} from "lucide-react";
import { api } from "@/lib/api";
import { officeModules } from "@/lib/office";
import { cn } from "@/lib/utils";

type ResultType = "space" | "folder" | "note" | "resource" | "shopping" | "task" | "event" | "goal" | "message" | "expense" | "opportunity";

interface Result {
  type: ResultType;
  id: string;
  title: string;
  detail?: string;
  href: string;
}

const typeMeta: Record<ResultType, { label: string; Icon: LucideIcon }> = {
  goal: { label: "Goals", Icon: Target },
  task: { label: "Tasks", Icon: ListChecks },
  event: { label: "Events", Icon: CalendarDays },
  note: { label: "Notes", Icon: FileText },
  resource: { label: "Learning", Icon: BookMarked },
  space: { label: "Spaces", Icon: FolderKanban },
  folder: { label: "Folders", Icon: Folder },
  shopping: { label: "Shopping", Icon: ShoppingBag },
  opportunity: { label: "Opportunities", Icon: Compass },
  expense: { label: "Expenses", Icon: Wallet },
  message: { label: "Messages", Icon: Mail },
};
const order = Object.keys(typeMeta) as ResultType[];

interface Row {
  key: string;
  group: string;
  title: string;
  detail?: string;
  href: string;
  Icon: LucideIcon;
}

const pages: Row[] = Object.values(officeModules).map((m) => ({ key: `go:${m.id}`, group: "Go to", title: m.label, detail: m.description, href: m.href, Icon: m.Icon }));

/** Opens with ⌘K / Ctrl+K (or the search button) and searches everything in The Office. */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [q, setQ] = React.useState("");
  const [results, setResults] = React.useState<Result[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLUListElement>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // ⌘K / Ctrl+K toggles the palette from anywhere in The Office.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const close = () => {
    onOpenChange(false);
    setQ("");
    setResults(null);
    setError("");
    setActive(0);
  };

  const search = (value: string) => {
    setQ(value);
    setActive(0);
    clearTimeout(timerRef.current);
    const term = value.trim();
    if (term.length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    timerRef.current = setTimeout(() => {
      api<{ results: Result[] }>(`/search?q=${encodeURIComponent(term)}`)
        .then((r) => {
          setResults(r.results);
          setError("");
        })
        .catch((e: Error) => setError(e.message))
        .finally(() => setLoading(false));
    }, 200);
  };

  const term = q.trim().toLowerCase();
  const rows: Row[] =
    term.length < 2
      ? pages.filter((p) => !term || p.title.toLowerCase().includes(term))
      : [
          ...pages.filter((p) => p.title.toLowerCase().includes(term)),
          ...[...(results ?? [])]
            .sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type))
            .map((r) => ({ key: `${r.type}:${r.id}`, group: typeMeta[r.type].label, title: r.title, detail: r.detail, href: r.href, Icon: typeMeta[r.type].Icon })),
        ];

  const go = (row: Row | undefined) => {
    if (!row) return;
    close();
    if (row.href !== pathname) router.push(row.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = rows.length ? (active + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length : 0;
      setActive(next);
      listRef.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(rows[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[8vh] sm:pt-[12vh]">
          <motion.div
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search The Office"
            className="relative flex max-h-[75vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-elevated"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-border px-4">
              {loading ? <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" /> : <Search className="size-4 shrink-0 text-muted-foreground" />}
              <input
                autoFocus
                value={q}
                onChange={(e) => search(e.target.value)}
                placeholder="Search notes, tasks, goals, learning…"
                aria-label="Search"
                role="combobox"
                aria-expanded="true"
                aria-controls="palette-results"
                aria-activedescendant={rows[active] ? `palette-${rows[active].key}` : undefined}
                className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
              />
              <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-[0.65rem] font-medium text-muted-foreground sm:block">Esc</kbd>
            </div>

            <ul ref={listRef} id="palette-results" role="listbox" className="flex-1 overflow-y-auto p-2">
              {rows.map((row, i) => {
                const first = i === 0 || rows[i - 1]!.group !== row.group;
                return (
                  <li key={row.key} role="presentation">
                    {first && <p className="px-3 pb-1 pt-3 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80 first:pt-1">{row.group}</p>}
                    <button
                      type="button"
                      id={`palette-${row.key}`}
                      role="option"
                      aria-selected={i === active}
                      data-index={i}
                      onMouseMove={() => setActive(i)}
                      onClick={() => go(row)}
                      className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left", i === active ? "bg-muted" : "")}
                    >
                      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md border border-border", i === active ? "border-accent/40 text-accent" : "text-muted-foreground")}>
                        <row.Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{row.title}</span>
                        {row.detail && <span className="block truncate text-xs text-muted-foreground">{row.detail}</span>}
                      </span>
                      {i === active && <CornerDownLeft className="size-3.5 shrink-0 text-muted-foreground" />}
                    </button>
                  </li>
                );
              })}
              {term.length >= 2 && results && !loading && !rows.length && (
                <li className="px-3 py-10 text-center text-sm text-muted-foreground">Nothing matches &ldquo;{q.trim()}&rdquo;.</li>
              )}
              {error && <li className="px-3 py-4 text-center text-sm text-destructive">{error}</li>}
            </ul>

            <div className="hidden items-center gap-4 border-t border-border px-4 py-2.5 text-xs text-muted-foreground sm:flex">
              <span><kbd className="font-sans">↑↓</kbd> to move</span>
              <span><kbd className="font-sans">↵</kbd> to open</span>
              <span className="ml-auto">Searches everything in The Office</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
