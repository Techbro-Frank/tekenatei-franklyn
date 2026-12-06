"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Menu, UserRound, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { navLinks, primaryCta } from "@/lib/constants";
import { profile } from "@/lib/content/profile";
import { transition } from "@/lib/motion";
import { useScrollDirection } from "@/hooks/use-scroll-direction";
import { Logo } from "@/components/layout/logo";
import { ButtonLink } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { socialIcons } from "@/components/ui/social-icons";

function isActive(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const { isAtTop } = useScrollDirection();
  const [open, setOpen] = useState(false);
  const menuId = useId();

  // Close the mobile menu on navigation. Tracking the previous path in state
  // (rather than an effect) avoids an extra render pass.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Lock page scroll and listen for Escape while the mobile menu is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const solid = !isAtTop || open;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300",
          // Opaque while the mobile menu is open so page content never shows through.
          open
            ? "border-border bg-background"
            : solid
              ? "surface-glass border-border"
              : "border-transparent bg-transparent",
        )}
      >
        <nav
          aria-label="Main"
          className="container-site flex h-16 items-center justify-between gap-2 sm:gap-4 lg:h-[72px]"
        >
          <Logo />

          {/* Desktop links */}
          <ul className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {link.label}
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-x-3.5 -bottom-px h-px bg-accent"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Right-hand actions */}
          <div className="flex items-center gap-2">
            <ThemeSwitcher />
            <Link
              href="/login"
              aria-label="Sign in"
              title="Sign in"
              className="hidden size-9 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:border-accent hover:text-foreground lg:inline-flex"
            >
              <UserRound className="size-4" />
            </Link>
            <ButtonLink
              href={primaryCta.href}
              size="sm"
              className="ml-1 hidden lg:inline-flex"
            >
              {primaryCta.label} <ArrowRight />
            </ButtonLink>

            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls={menuId}
              aria-label={open ? "Close menu" : "Open menu"}
              className="inline-flex size-10 items-center justify-center rounded-md border border-border text-foreground transition-colors hover:border-accent active:bg-muted lg:hidden"
            >
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile menu: rendered OUTSIDE the header. The header's backdrop blur makes it the
          containing block for fixed children in Safari, which would squash this panel to 0px. */}
      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={transition.fast}
            className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto overscroll-contain border-t border-border bg-background lg:hidden"
          >
            <div className="container-site flex min-h-full flex-col py-6">
              <ul className="flex flex-col">
                {navLinks.map((link, i) => {
                  const active = isActive(pathname, link.href);
                  return (
                    <motion.li
                      key={link.href}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ ...transition.fast, delay: 0.04 * i }}
                      className="border-b border-border"
                    >
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center justify-between py-4 font-display text-2xl transition-colors",
                          active
                            ? "text-accent"
                            : "text-foreground hover:text-accent",
                        )}
                      >
                        {link.label}
                        <ArrowRight className="size-4 opacity-50" />
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>

              <div className="mt-8 flex flex-col gap-3">
                <ButtonLink
                  href={primaryCta.href}
                  size="lg"
                  onClick={() => setOpen(false)}
                >
                  {primaryCta.label} <ArrowRight />
                </ButtonLink>
                <ButtonLink
                  href="/login"
                  variant="secondary"
                  size="lg"
                  onClick={() => setOpen(false)}
                >
                  <UserRound /> Sign in
                </ButtonLink>
              </div>

              <div className="mt-auto pt-10">
                <a
                  href={`mailto:${profile.contact.email}`}
                  className="text-sm text-muted-foreground transition-colors hover:text-accent"
                >
                  {profile.contact.email}
                </a>
                <div className="mt-4 flex gap-2">
                  {profile.socials.map((s) => {
                    const Icon = socialIcons[s.label];
                    return (
                      <a
                        key={s.label}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={s.label}
                        className="inline-flex size-10 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:border-accent hover:text-accent"
                      >
                        <Icon className="size-4" />
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
