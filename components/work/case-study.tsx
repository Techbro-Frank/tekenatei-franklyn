import Image from "next/image";
import { ArrowUpRight, Bus, Car, Plane, Ticket } from "lucide-react";
import type { Project } from "@/lib/content";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/ui/reveal";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";

/** Screenshot inside a minimal browser window. */
function BrowserFrame({ project, priority }: { project: Project; priority?: boolean }) {
  const host = project.url ? new URL(project.url).host.replace(/^www\./, "") : project.name.toLowerCase().replace(/\s+/g, "");
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-elevated">
      <div className="flex items-center gap-3 border-b border-border px-4 py-2.5">
        <span aria-hidden className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]/80" />
          <span className="size-2.5 rounded-full bg-[#febc2e]/80" />
          <span className="size-2.5 rounded-full bg-[#28c840]/80" />
        </span>
        <span className="truncate rounded-md bg-muted px-3 py-1 text-xs text-muted-foreground">{host}</span>
      </div>
      <div className={cn("relative aspect-[16/10]", project.imageFit === "contain" ? "bg-white" : "bg-muted")}>
        {project.image.src ? (
          <Image
            src={project.image.src}
            alt={project.image.alt}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 600px, 100vw"
            className={project.imageFit === "contain" ? "object-contain p-6 sm:p-10" : "object-cover object-top"}
          />
        ) : (
          // Designed placeholder when no screenshot is available yet.
          <div
            role="img"
            aria-label={project.image.alt}
            className="bg-spotlight absolute inset-0 flex flex-col items-center justify-center gap-5"
          >
            <span className="font-display text-4xl font-semibold text-foreground sm:text-5xl">{project.name}</span>
            <span aria-hidden className="flex gap-3 text-accent">
              {[Plane, Bus, Car, Ticket].map((Icon, i) => (
                <span key={i} className="flex size-11 items-center justify-center rounded-lg border border-border bg-card">
                  <Icon className="size-5" />
                </span>
              ))}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <h3 className="font-sans text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{children}</h3>;
}

export function CaseStudy({ project, index }: { project: Project; index: number }) {
  const flip = index % 2 === 1;
  return (
    <article
      id={project.slug}
      aria-labelledby={`${project.slug}-title`}
      className="scroll-mt-24 border-t border-border py-12 first:border-t-0 first:pt-4 lg:scroll-mt-28 lg:py-16"
    >
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
        <Reveal className={cn("lg:sticky lg:top-28", flip && "lg:order-2")}>
          <BrowserFrame project={project} priority={index === 0} />
        </Reveal>

        <Reveal delay={0.08}>
          <div className="flex flex-wrap items-center gap-2">
            <span aria-hidden className="nums font-display text-sm font-semibold text-accent">
              {String(index + 1).padStart(2, "0")}
            </span>
            <Badge variant="accent">{project.type}</Badge>
            {project.year && <Badge variant="outline">{project.year}</Badge>}
          </div>
          <h2 id={`${project.slug}-title`} className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">
            {project.name}
          </h2>
          <p className="mt-2 text-lg leading-relaxed text-muted-foreground">{project.tagline}</p>

          <dl className="mt-6 grid gap-4 border-y border-border py-5 sm:grid-cols-2">
            <div>
              <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">My role</dt>
              <dd className="mt-1 text-sm font-medium text-foreground">{project.myRole}</dd>
            </div>
            <div>
              <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Client</dt>
              <dd className="mt-1 text-sm font-medium text-foreground">{project.client}</dd>
            </div>
          </dl>

          <div className="mt-6 space-y-6">
            <section>
              <Label>The challenge</Label>
              <p className="mt-2 text-[0.98rem] leading-relaxed text-muted-foreground">{project.challenge}</p>
            </section>
            <section>
              <Label>What was built</Label>
              <p className="mt-2 text-[0.98rem] leading-relaxed text-muted-foreground">{project.solution}</p>
            </section>
            <section>
              <Label>Outcomes</Label>
              <ul className="mt-3 space-y-2">
                {project.outcomes.map((o) => (
                  <li key={o} className="flex gap-3 text-[0.98rem] leading-relaxed text-foreground">
                    <span aria-hidden className="mt-[0.6rem] size-1.5 shrink-0 rounded-full bg-accent" />
                    {o}
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <Label>Scope</Label>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {project.scope.map((s) => (
                  <li key={s}>
                    <Badge variant="outline">{s}</Badge>
                  </li>
                ))}
              </ul>
            </section>
            {project.stack && project.stack.length > 0 && (
              <section>
                <Label>Built with</Label>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {project.stack.map((s) => (
                    <li
                      key={s}
                      className="rounded-md border border-[color-mix(in_oklab,var(--accent)_35%,var(--border))] bg-[color-mix(in_oklab,var(--accent)_8%,transparent)] px-2.5 py-1 font-mono text-xs text-foreground"
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {project.url && (
            <ButtonLink href={project.url} variant="secondary" className="mt-8">
              Visit live site <ArrowUpRight />
            </ButtonLink>
          )}
        </Reveal>
      </div>
    </article>
  );
}
