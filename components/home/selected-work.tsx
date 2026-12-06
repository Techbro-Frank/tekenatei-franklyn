import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, LockKeyhole } from "lucide-react";
import { confidentialWork, featuredProjects, homeCopy } from "@/lib/content";
import { Section, SectionHeading } from "@/components/ui/section";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/reveal";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";

export function SelectedWork() {
  const copy = homeCopy.work;
  return (
    <Section tone="muted" aria-labelledby="work-title">
      <SectionHeading
        eyebrow={copy.eyebrow}
        title={<span id="work-title">{copy.title}</span>}
        lead={copy.lead}
        action={
          <ButtonLink href="/work" variant="secondary">
            View all work <ArrowRight />
          </ButtonLink>
        }
      />

      <RevealGroup className="grid gap-5 md:grid-cols-2">
        {featuredProjects.map((p, i) => (
          <RevealItem
            key={p.slug}
            as="article"
            className="touch-focus group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-[border-color,box-shadow,transform] active:scale-[0.99] duration-500 ease-[var(--ease-executive)] hover:-translate-y-1 hover:border-[color-mix(in_oklab,var(--accent)_55%,var(--border))] hover:shadow-elevated"
          >
            <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-muted">
              <Image
                src={p.image.src}
                alt={p.image.alt}
                fill
                sizes="(min-width: 1200px) 580px, (min-width: 768px) 50vw, 100vw"
                priority={i < 2}
                className="object-cover object-top transition-transform duration-700 ease-[var(--ease-executive)] group-hover:scale-[1.03]"
              />
            </div>

            <div className="flex flex-1 flex-col p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent">{p.type}</Badge>
                {p.year && <Badge variant="outline">{p.year}</Badge>}
              </div>
              <h3 className="mt-4 text-2xl font-semibold leading-tight">
                {/* Stretched link: the whole card opens the case study. */}
                <Link href={`/work#${p.slug}`} className="after:absolute after:inset-0 after:content-['']">
                  {p.name}
                </Link>
              </h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">{p.tagline}</p>
              <p className="mt-4 text-sm text-foreground">
                <span className="text-muted-foreground">Role: </span>
                {p.myRole}
              </p>

              <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-sm font-medium">
                <span className="inline-flex items-center gap-1.5 text-accent">
                  Case study <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                </span>
                {p.url && (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative z-10 inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Live site <ArrowUpRight className="size-4" />
                  </a>
                )}
              </div>
            </div>
          </RevealItem>
        ))}
      </RevealGroup>

      {/* Work that can't be shown */}
      <Reveal className="mt-5 flex flex-col gap-6 rounded-xl border border-dashed border-[color-mix(in_oklab,var(--accent)_45%,var(--border))] bg-card p-6 sm:p-7 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-accent">
            <LockKeyhole className="size-5" />
          </span>
          <div className="max-w-2xl">
            <h3 className="text-xl font-semibold">{confidentialWork.title}</h3>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">{confidentialWork.text}</p>
            <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Areas">
              {confidentialWork.areas.map((a) => (
                <li key={a}>
                  <Badge variant="outline">{a}</Badge>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <ButtonLink href={confidentialWork.cta.href} variant="secondary" className="shrink-0">
          {confidentialWork.cta.label} <ArrowRight />
        </ButtonLink>
      </Reveal>
    </Section>
  );
}
