import { ArrowRight } from "lucide-react";
import { homeCopy, profile, stats } from "@/lib/content";
import { Section } from "@/components/ui/section";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/reveal";
import { ButtonLink } from "@/components/ui/button";
import { CountUp } from "@/components/ui/count-up";

export function AboutIntro() {
  const copy = homeCopy.about;
  return (
    <Section id="about" aria-labelledby="about-title">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        {/* Statement */}
        <Reveal>
          <p className="eyebrow mb-4">{copy.eyebrow}</p>
          <h2 id="about-title" className="text-3xl font-semibold leading-[1.12] sm:text-4xl lg:text-[2.85rem]">
            {copy.statement}
          </h2>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
            <ButtonLink href="/about" variant="link">
              More about me <ArrowRight />
            </ButtonLink>
            <ButtonLink href="/journey" variant="link">
              Read my journey <ArrowRight />
            </ButtonLink>
          </div>
        </Reveal>

        {/* Intro + facts */}
        <Reveal delay={0.1}>
          <div className="space-y-4 text-base leading-relaxed text-muted-foreground sm:text-[1.05rem]">
            {profile.intro.map((p, i) => (
              <p key={i} className={i === 0 ? "text-foreground" : undefined}>
                {p}
              </p>
            ))}
          </div>
          <dl className="mt-8 grid gap-x-8 gap-y-4 border-t border-border pt-6 sm:grid-cols-2">
            {copy.facts.map((f) => (
              <div key={f.label}>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{f.label}</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">{f.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>

      {/* Numbers */}
      <RevealGroup className="mt-14 grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card lg:mt-16 lg:grid-cols-4">
        {stats.map((s, i) => (
          <RevealItem
            key={s.label}
            className={[
              "flex flex-col-reverse justify-end gap-2 p-5 sm:p-7",
              i % 2 === 1 ? "border-l border-border" : "",
              i >= 2 ? "border-t border-border lg:border-t-0" : "",
              i === 2 ? "lg:border-l" : "",
            ].join(" ")}
          >
            <p className="text-sm leading-snug text-muted-foreground">{s.label}</p>
            <CountUp value={s.value} className="nums font-display text-4xl font-semibold leading-none text-accent sm:text-5xl" />
          </RevealItem>
        ))}
      </RevealGroup>
    </Section>
  );
}
