import { ArrowUpRight, ChevronDown } from "lucide-react";
import { aboutCopy, formatDuration, formatRange, roles } from "@/lib/content";
import { cn } from "@/lib/utils";
import { Section, SectionHeading } from "@/components/ui/section";
import { RevealGroup, RevealItem } from "@/components/ui/reveal";
import { Badge, StatusDot } from "@/components/ui/badge";

export function ExperienceTimeline() {
  const copy = aboutCopy.experience;
  return (
    <Section id="experience" aria-labelledby="experience-title">
      <SectionHeading eyebrow={copy.eyebrow} title={<span id="experience-title">{copy.title}</span>} lead={copy.lead} />

      <RevealGroup as="ol" className="relative">
        {/* Vertical rule */}
        <span aria-hidden className="absolute bottom-2 left-[7px] top-2 w-px bg-border sm:left-[9px]" />

        {roles.map((role) => {
          const current = role.end === null;
          return (
            <RevealItem key={role.id} as="li" className="relative pb-8 pl-8 last:pb-0 sm:pl-12">
              {/* Node */}
              <span
                aria-hidden
                className={cn(
                  "absolute left-0 top-1.5 size-[15px] rounded-full border-2 sm:size-[19px]",
                  current ? "border-accent bg-[color-mix(in_oklab,var(--accent)_25%,var(--background))]" : "border-border bg-background"
                )}
              />

              <details className="disclosure touch-focus group rounded-xl border border-border bg-card transition-colors hover:border-[color-mix(in_oklab,var(--accent)_45%,var(--border))]">
                <summary className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                  <div className="min-w-0">
                    <p className="nums flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-muted-foreground">
                      {current && (
                        <span className="inline-flex items-center gap-1.5 text-accent">
                          <StatusDot /> Current
                        </span>
                      )}
                      <span>{formatRange(role.start, role.end)}</span>
                      <span aria-hidden>·</span>
                      <span>{formatDuration(role.start, role.end)}</span>
                    </p>
                    <h3 className="mt-2 text-xl font-semibold leading-snug sm:text-2xl">{role.title}</h3>
                    <p className="mt-1 text-[0.95rem] text-foreground">
                      {role.company.legalName && role.company.legalName !== role.company.name
                        ? `${role.company.name} (${role.company.legalName})`
                        : role.company.name}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {role.company.region ?? role.company.location} · {role.employment} · {role.workMode}
                    </p>
                    <p className="mt-3 max-w-3xl text-[0.95rem] leading-relaxed text-muted-foreground">{role.summary}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                    <span className="group-open:hidden">Responsibilities</span>
                    <span className="hidden group-open:inline">Less</span>
                    <ChevronDown className="size-3.5 transition-transform duration-300 group-open:rotate-180" />
                  </span>
                </summary>

                <div className="border-t border-border px-5 pb-6 pt-5 sm:px-6">
                  <h4 className="font-sans text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Responsibilities
                  </h4>
                  <ul className="mt-3 space-y-2">
                    {role.responsibilities.map((r) => (
                      <li key={r} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
                        <span aria-hidden className="mt-[0.5rem] size-1.5 shrink-0 rounded-full bg-accent" />
                        {r}
                      </li>
                    ))}
                  </ul>

                  {role.highlights && (
                    <>
                      <h4 className="mt-5 font-sans text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        Highlights
                      </h4>
                      <ul className="mt-3 space-y-2">
                        {role.highlights.map((h) => (
                          <li key={h} className="flex gap-3 text-sm leading-relaxed text-foreground">
                            <span aria-hidden className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-accent" />
                            {h}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                    <ul className="flex flex-wrap gap-1.5" aria-label="Skills">
                      {role.skills.map((s) => (
                        <li key={s}>
                          <Badge variant="outline">{s}</Badge>
                        </li>
                      ))}
                    </ul>
                    {role.company.url && (
                      <a
                        href={role.company.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                      >
                        {role.company.urlLabel ?? role.company.name} <ArrowUpRight className="size-4" />
                      </a>
                    )}
                  </div>
                </div>
              </details>
            </RevealItem>
          );
        })}
      </RevealGroup>
    </Section>
  );
}
