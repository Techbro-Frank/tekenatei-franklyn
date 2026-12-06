import type { Metadata } from "next";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { generatePageMetadata } from "@/lib/metadata";
import { confidentialWork, projects } from "@/lib/content";
import { PageHeader } from "@/components/ui/page-header";
import { CaseStudy } from "@/components/work/case-study";
import { Section } from "@/components/ui/section";
import { Reveal } from "@/components/ui/reveal";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = generatePageMetadata({
  title: "Work",
  description:
    "Case studies from Tekenatei Franklyn: Anli hospitality SaaS, The Corniche Hotel, AVAC Horizons, Caades Energies and Hello Sauri, plus confidential work under NDA.",
});

export default function WorkPage() {
  return (
    <>
      <PageHeader
        eyebrow="Work"
        title="Products, platforms and the businesses behind them."
        lead="A hospitality platform built from the ground up, the digital front doors of the companies I work with, and the product that started it all."
      >
        <nav aria-label="Projects" className="mt-10 border-t border-border pt-6">
          <ol className="flex flex-wrap gap-2">
            {projects.map((p, i) => (
              <li key={p.slug}>
                <a
                  href={`#${p.slug}`}
                  className="inline-flex items-center gap-2 rounded-full border border-border px-3.5 py-2 text-sm active:bg-muted sm:py-1.5 text-muted-foreground transition-colors hover:border-accent hover:text-foreground"
                >
                  <span className="nums font-display text-xs text-accent">{String(i + 1).padStart(2, "0")}</span>
                  {p.name}
                </a>
              </li>
            ))}
            <li>
              <a
                href="#confidential"
                className="inline-flex items-center gap-2 rounded-full border border-dashed border-border px-3.5 py-2 text-sm active:bg-muted sm:py-1.5 text-muted-foreground transition-colors hover:border-accent hover:text-foreground"
              >
                <LockKeyhole className="size-3.5 text-accent" /> Under NDA
              </a>
            </li>
          </ol>
        </nav>
      </PageHeader>

      <div className="container-site">
        {projects.map((p, i) => (
          <CaseStudy key={p.slug} project={p} index={i} />
        ))}
      </div>

      <Section id="confidential" tone="muted" aria-labelledby="confidential-title" className="scroll-mt-16">
        <Reveal className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <span className="flex size-12 items-center justify-center rounded-lg border border-border bg-card text-accent">
              <LockKeyhole className="size-5" />
            </span>
            <h2 id="confidential-title" className="mt-5 text-3xl font-semibold sm:text-4xl">
              {confidentialWork.title}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">{confidentialWork.text}</p>
            <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Areas">
              {confidentialWork.areas.map((a) => (
                <li key={a}>
                  <Badge variant="outline">{a}</Badge>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 sm:p-7">
            <p className="font-display text-xl font-semibold">Have a project in mind?</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Websites, web apps, product strategy or a second opinion on your technology. Let&apos;s talk about what you need.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <ButtonLink href="/contact?topic=One-time%20project">
                Start a project <ArrowRight />
              </ButtonLink>
              <ButtonLink href={confidentialWork.cta.href} variant="secondary">
                {confidentialWork.cta.label}
              </ButtonLink>
            </div>
          </div>
        </Reveal>
      </Section>
    </>
  );
}
