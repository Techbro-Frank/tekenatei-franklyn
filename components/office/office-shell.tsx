"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Loader2, LogOut, Menu, Search, X } from "lucide-react";
import { api, ApiError, type InboxMessage, type OfficeUser } from "@/lib/api";
import { moduleForPath, officeModules, officeNav, type OfficeModule } from "@/lib/office";
import { cn } from "@/lib/utils";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { OfficeContext } from "./office-context";
import { Reminders } from "./reminders";
import { CommandPalette } from "./command-palette";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

function NavItem({ item, active, badge, onNavigate }: { item: OfficeModule; active: boolean; badge?: number; onNavigate?: () => void }) {
  const { Icon } = item;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors lg:py-2",
        active ? "text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
      )}
    >
      {active && (
        <motion.span
          layoutId="office-nav-active"
          aria-hidden
          className="absolute inset-0 rounded-lg border border-[color-mix(in_oklab,var(--accent)_35%,var(--border))] bg-[color-mix(in_oklab,var(--accent)_12%,transparent)]"
          transition={{ type: "spring", stiffness: 500, damping: 40 }}
        />
      )}
      <Icon className={cn("relative size-[1.1rem] shrink-0", active ? "text-accent" : "text-muted-foreground group-hover:text-foreground")} />
      <span className="relative flex-1">{item.label}</span>
      {badge ? (
        <span className="nums relative rounded-full bg-accent px-1.5 py-0.5 text-[0.7rem] font-semibold leading-none text-accent-foreground">
          {badge}
        </span>
      ) : null}
    </Link>
  );
}

function Sidebar({ pathname, unread, user, onNavigate, onSignOut, signingOut }: {
  pathname: string;
  unread: number;
  user: OfficeUser;
  onNavigate?: () => void;
  onSignOut: () => void;
  signingOut: boolean;
}) {
  const isActive = (m: OfficeModule) => (m.href === "/office" ? pathname === "/office" : pathname.startsWith(m.href));
  return (
    <div className="flex h-full flex-col">
      <Link href="/office" onClick={onNavigate} className="flex items-center gap-3 px-5 py-5">
        <span className="flex size-10 items-center justify-center rounded-lg border border-[color-mix(in_oklab,var(--accent)_55%,transparent)] font-display text-base font-semibold text-accent">
          TF
        </span>
        <span className="leading-tight">
          <span className="block font-display text-lg font-semibold">The Office</span>
          <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-accent">Private</span>
        </span>
      </Link>

      <nav aria-label="Office" className="flex-1 space-y-6 overflow-y-auto px-3 pb-4 pt-2">
        {officeNav.map((group) => (
          <div key={group.title}>
            <p className="px-3 pb-2 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground/80">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.id}>
                  <NavItem item={item} active={isActive(item)} badge={item.id === "inbox" ? unread : undefined} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-1 border-t border-border p-3">
        <NavItem item={officeModules.settings} active={pathname.startsWith("/office/settings")} onNavigate={onNavigate} />
        <div className="flex items-center gap-3 rounded-lg px-3 py-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            {initials(user.name)}
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-medium">{user.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
          </span>
          <button
            type="button"
            onClick={onSignOut}
            disabled={signingOut}
            aria-label="Sign out"
            title="Sign out"
            className="flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {signingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * The Office frame: checks the session with the API, then renders the sidebar,
 * top bar and page. Anyone without a valid session is sent to /login.
 */
export function OfficeShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() ?? "/office";
  const reduce = useReducedMotion();
  const [user, setUser] = React.useState<OfficeUser | null>(null);
  const [unread, setUnread] = React.useState(0);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    api<{ user: OfficeUser }>("/auth/me")
      .then(async ({ user }) => {
        if (cancelled) return;
        setUser(user);
        const { messages } = await api<{ messages: InboxMessage[] }>("/messages");
        if (!cancelled) setUnread(messages.filter((m) => !m.read).length);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
      });
    return () => {
      cancelled = true;
    };
    // Check once when The Office opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close the drawer with Escape, and lock page scroll while it's open.
  React.useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const signOut = React.useCallback(async () => {
    setSigningOut(true);
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
  }, [router]);

  const ctx = React.useMemo(() => (user ? { user, unread, setUnread, signOut } : null), [user, unread, signOut]);

  if (!ctx) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4 text-muted-foreground">
          <span className="flex size-12 items-center justify-center rounded-lg border border-[color-mix(in_oklab,var(--accent)_55%,transparent)] font-display text-lg font-semibold text-accent">
            TF
          </span>
          <span className="flex items-center gap-2 text-sm">
            <Loader2 className="size-4 animate-spin" /> Opening your office…
          </span>
        </div>
      </div>
    );
  }

  const current = moduleForPath(pathname);
  const sidebarProps = { pathname, unread, user: ctx.user, onSignOut: signOut, signingOut };

  return (
    <OfficeContext.Provider value={ctx}>
      <Reminders />
      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
      <div className="min-h-screen bg-[color-mix(in_oklab,var(--muted)_35%,var(--background))]">
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-card lg:block">
          <Sidebar {...sidebarProps} />
        </aside>

        {/* Mobile drawer */}
        <AnimatePresence>
          {menuOpen && (
            <>
              <motion.div
                key="scrim"
                className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMenuOpen(false)}
              />
              <motion.aside
                key="drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Office menu"
                className="fixed inset-y-0 left-0 z-50 w-[min(18rem,85vw)] border-r border-border bg-card shadow-elevated lg:hidden"
                initial={reduce ? { opacity: 0 } : { x: "-100%" }}
                animate={reduce ? { opacity: 1 } : { x: 0 }}
                exit={reduce ? { opacity: 0 } : { x: "-100%" }}
                transition={{ type: "tween", duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="absolute right-3 top-5 flex size-10 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-5" />
                </button>
                <Sidebar {...sidebarProps} onNavigate={() => setMenuOpen(false)} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <div className="lg:pl-64">
          {/* Top bar */}
          <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open menu"
                className="-ml-1 flex size-10 items-center justify-center rounded-md text-foreground hover:bg-muted lg:hidden"
              >
                <Menu className="size-5" />
              </button>
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <current.Icon className="hidden size-5 shrink-0 text-accent sm:block" />
                <h1 className="truncate font-display text-xl font-semibold">{current.label}</h1>
              </div>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search (Ctrl K)"
                className="flex h-10 items-center gap-2 rounded-md text-muted-foreground transition-colors hover:text-foreground max-sm:w-10 max-sm:justify-center max-sm:hover:bg-muted sm:w-56 sm:border sm:border-border sm:bg-card sm:px-3 sm:text-sm sm:hover:border-[color-mix(in_oklab,var(--accent)_40%,var(--border))]"
              >
                <Search className="size-4 shrink-0" />
                <span className="hidden flex-1 text-left sm:block">Search…</span>
                <kbd className="hidden rounded border border-border px-1.5 py-0.5 font-sans text-[0.65rem] font-medium sm:block">⌘K</kbd>
              </button>
              <Link
                href="/"
                className="hidden items-center gap-1.5 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
              >
                View site <ArrowUpRight className="size-3.5" />
              </Link>
              <ThemeSwitcher />
            </div>
          </header>

          {/* Re-keyed per page so each page fades in. (The root layout already provides <main>.) */}
          <motion.div
            key={pathname}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
          >
            <div className="mx-auto max-w-6xl">
              <React.Suspense>{children}</React.Suspense>
            </div>
          </motion.div>
        </div>
      </div>
    </OfficeContext.Provider>
  );
}
