import { ArrowRight, Heart } from "lucide-react";
import { journeyCopy, profile } from "@/lib/content";
import { Section, SectionHeading } from "@/components/ui/section";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/reveal";
import { ButtonLink } from "@/components/ui/button";

/** Values, the people who made the journey possible, and a closing note to the reader. */
export function JourneyClose() {
  const { values, gratitude, closing } = journeyCopy;
  return (
    <>
      {/* Values */}
      <Section tone="muted" aria-labelledby="values-title">
        <SectionHeading eyebrow={values.eyebrow} title={<span id="values-title">{values.title}</span>} lead={values.lead} />
        <RevealGroup as="ol" className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {values.items.map((v, i) => (
            <RevealItem key={v.title} as="li" className="bg-card p-6 sm:p-7">
              <span aria-hidden className="nums font-display text-sm font-semibold text-accent">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-2xl font-semibold">{v.title}</h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">{v.text}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </Section>

      {/* Gratitude: always in the deep-navy "chapter break" palette */}
      <section
        data-theme="executive"
        aria-labelledby="gratitude-title"
        className="bg-spotlight section-y bg-[color-mix(in_oklab,var(--background)_72%,black)] text-foreground"
      >
        <div className="container-site">
          <Reveal className="max-w-3xl">
            <p className="eyebrow mb-4">{gratitude.eyebrow}</p>
            <h2 id="gratitude-title" className="text-3xl font-medium italic leading-tight sm:text-4xl lg:text-[2.75rem]">
              {gratitude.title}
            </h2>
          </Reveal>
          <RevealGroup className="mt-10 grid gap-5 lg:grid-cols-3">
            {gratitude.people.map((p) => (
              <RevealItem key={p.name} as="article" className="rounded-xl border border-border bg-card/60 p-6 sm:p-7">
                <Heart aria-hidden className="size-5 text-accent" />
                <h3 className="mt-4 text-2xl font-semibold">{p.name}</h3>
                <p className="mt-3 text-[0.98rem] leading-relaxed text-muted-foreground">{p.text}</p>
              </RevealItem>
            ))}
          </RevealGroup>
          <Reveal>
            <p className="mt-8 font-display text-lg italic text-accent">{gratitude.closing}</p>
          </Reveal>
        </div>
      </section>

      {/* Note to the reader */}
      <Section aria-labelledby="closing-title">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="eyebrow mb-5 justify-center">{closing.eyebrow}</p>
          {closing.paragraphs.map((p) => (
            <p key={p} className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              {p}
            </p>
          ))}
          <h2 id="closing-title" className="mt-8 flex flex-col gap-1 text-2xl font-medium leading-snug sm:text-3xl">
            {closing.lines.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </h2>
          <p className="mt-8 font-display text-lg italic text-accent">
            {closing.signoff} — {profile.firstName}
          </p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/about" variant="secondary" size="lg">
              Who I am today
            </ButtonLink>
            <ButtonLink href="/work" size="lg">
              See what I&apos;ve built <ArrowRight />
            </ButtonLink>
          </div>
        </Reveal>
      </Section>
    </>
  );
}
