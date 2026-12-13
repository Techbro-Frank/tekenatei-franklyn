import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { officeModules } from "@/lib/office";

/** Modules still being built: a preview of what each one will do. */
const upcoming = Object.values(officeModules).filter((m) => m.phase);

export function generateStaticParams() {
  return upcoming.map((m) => ({ module: m.id }));
}

export const dynamicParams = false;

export default async function UpcomingModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module: id } = await params;
  const mod = upcoming.find((m) => m.id === id);
  if (!mod) notFound();
  const { Icon } = mod;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="bg-spotlight relative border-b border-border p-6 sm:p-10">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-4 -top-8 select-none font-display text-[9rem] font-semibold leading-none text-[color-mix(in_oklab,var(--accent)_7%,transparent)]"
        >
          {String(mod.phase).padStart(2, "0")}
        </span>
        <div className="relative">
          <span className="flex size-14 items-center justify-center rounded-xl border border-border bg-background text-accent">
            <Icon className="size-6" />
          </span>
          <p className="eyebrow mt-6">Phase {mod.phase} of the build</p>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">{mod.label}</h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">{mod.description}</p>
        </div>
      </div>
      <div className="p-6 sm:p-10">
        <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">What this will do</h3>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {mod.features?.map((f) => (
            <li key={f} className="flex gap-3 rounded-xl border border-border bg-background p-4 text-sm leading-relaxed">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--accent)_15%,transparent)] text-accent">
                <Check className="size-3" />
              </span>
              {f}
            </li>
          ))}
        </ul>
        <Link href="/office" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-accent underline-offset-4 hover:underline">
          <ArrowLeft className="size-4" /> Back to dashboard
        </Link>
      </div>
    </div>
  );
}
