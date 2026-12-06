import Link from "next/link";
import { cn } from "@/lib/utils";
import { profile } from "@/lib/content/profile";

/** TF monogram with the name and "The Digital Leader" wordmark. */
export function Logo({ className, onClick }: { className?: string; onClick?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label={`${profile.name}, home`}
      className={cn("group flex min-w-0 items-center gap-2.5 sm:gap-3", className)}
    >
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-md border sm:size-10 border-[color-mix(in_oklab,var(--accent)_55%,var(--border))] font-display text-base font-semibold tracking-tight text-accent transition-colors sm:text-[1.05rem] duration-300 group-hover:bg-[color-mix(in_oklab,var(--accent)_12%,transparent)]"
      >
        TF
      </span>
      <span className="flex min-w-0 flex-col whitespace-nowrap leading-none">
        <span className="font-display text-[0.98rem] font-semibold tracking-tight text-foreground sm:text-[1.05rem]">
          {profile.name}
        </span>
        <span className="mt-1 text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-accent sm:text-[0.62rem] sm:tracking-[0.22em]">
          {profile.brand}
        </span>
      </span>
    </Link>
  );
}
