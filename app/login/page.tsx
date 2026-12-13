import { Suspense } from "react";
import type { Metadata } from "next";
import { CalendarCheck, NotebookPen, Target, TrendingUp } from "lucide-react";
import { generatePageMetadata } from "@/lib/metadata";
import { LoginForm } from "@/components/login/login-form";

export const metadata: Metadata = generatePageMetadata({
  title: "Sign in",
  description: "Sign in to The Office.",
  noIndex: true,
});

const features = [
  { Icon: Target, text: "Goals & priorities" },
  { Icon: CalendarCheck, text: "Daily activity log" },
  { Icon: NotebookPen, text: "Notes & records" },
  { Icon: TrendingUp, text: "Progress tracking" },
];

/** Sign-in to "The Office": Tekenatei's private personal management space. */
export default function LoginPage() {
  return (
    <div className="pb-16 pt-24 lg:pb-24 lg:pt-32">
      <div className="container-site">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-2xl border border-border bg-card shadow-elevated lg:grid-cols-[1fr_1.05fr]">
          {/* Brand panel */}
          <aside className="band bg-spotlight relative overflow-hidden bg-background p-7 text-foreground sm:p-9 lg:p-11">
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-10 -right-6 select-none font-display text-[11rem] font-semibold leading-none text-[color-mix(in_oklab,var(--accent)_8%,transparent)]"
            >
              TF
            </span>
            <div className="relative">
              <span className="flex size-12 items-center justify-center rounded-lg border border-[color-mix(in_oklab,var(--accent)_55%,transparent)] font-display text-lg font-semibold text-accent">
                TF
              </span>
              <p className="eyebrow mt-8">The Office</p>
              <h2 className="mt-3 text-2xl font-semibold leading-snug sm:text-3xl">Your personal command centre.</h2>
              <p className="mt-3 max-w-sm text-[0.95rem] leading-relaxed text-muted-foreground">
                Plan the work, record the days and measure the progress. Everything in one private place.
              </p>
              <ul className="mt-8 hidden gap-3 sm:grid sm:grid-cols-2">
                {features.map(({ Icon, text }) => (
                  <li key={text} className="flex items-center gap-2.5 text-sm text-foreground">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-card text-accent">
                      <Icon className="size-4" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Form */}
          <div className="p-7 sm:p-9 lg:p-11">
            <h1 className="text-3xl font-semibold">Welcome back</h1>
            <p className="mt-2 text-sm text-muted-foreground">Sign in to continue to your office.</p>
            <div className="mt-8">
              <Suspense>
                <LoginForm />
              </Suspense>
            </div>
            <p className="mt-6 border-t border-border pt-5 text-xs text-muted-foreground">
              Private area. Access is by invitation only.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
