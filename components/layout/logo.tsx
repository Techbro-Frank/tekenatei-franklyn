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
      className={cn("group flex items-center gap-3", className)}
    >
      <span
        aria-hidden
        className="flex size-10 items-center justify-center rounded-md border border-[color-mix(in_oklab,var(--accent)_55%,var(--border))] font-display text-[1.05rem] font-semibold tracking-tight text-accent transition-colors duration-300 group-hover:bg-[color-mix(in_oklab,var(--accent)_12%,transparent)]"
      >
        TF
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.05rem] font-semibold tracking-tight text-foreground">{profile.name}</span>
        <span className="mt-1 text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-accent">
          {profile.brand}
        </span>
      </span>
    </Link>
  );
}
