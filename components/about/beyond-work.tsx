import { ArrowRight } from "lucide-react";
import { aboutCopy, interests } from "@/lib/content";
import { Section } from "@/components/ui/section";
import { Reveal } from "@/components/ui/reveal";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";

export function BeyondWork() {
  const copy = aboutCopy.beyond;
  const cta = aboutCopy.journeyCta;
  return (
    <Section tone="muted" aria-labelledby="beyond-title">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <Reveal>
          <p className="eyebrow mb-3">{copy.eyebrow}</p>
          <h2 id="beyond-title" className="text-3xl font-semibold leading-tight sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{copy.text}</p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Pastimes">
            {copy.pastimes.map((p) => (
              <li key={p}>
                <Badge className="px-3 py-1 text-sm">{p}</Badge>
              </li>
            ))}
          </ul>

          {/* Journey teaser */}
          <div className="mt-10 rounded-xl border border-border bg-card p-6">
            <h3 className="text-xl font-semibold">{cta.title}</h3>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">{cta.text}</p>
            <ButtonLink href="/journey" variant="link" className="mt-4">
              {cta.label} <ArrowRight />
            </ButtonLink>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <h3 className="font-sans text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Interests &amp; ambitions
          </h3>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {interests.map((i) => (
              <li key={i.id} className="flex items-start justify-between gap-4 py-4">
                <div>
                  <p className="font-display text-lg font-semibold leading-snug">{i.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{i.description}</p>
                </div>
                <Badge variant={i.stage === "Grounded" ? "accent" : "outline"} className="mt-1 shrink-0">
                  {i.stage}
                </Badge>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </Section>
  );
}
