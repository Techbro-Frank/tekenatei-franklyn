import { ArrowRight, ChartLine, Compass, Layers, UsersRound, type LucideIcon } from "lucide-react";
import { engagementTypes, homeCopy, services } from "@/lib/content";
import { Section, SectionHeading } from "@/components/ui/section";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/reveal";
import { ButtonLink } from "@/components/ui/button";

const icons: Record<string, LucideIcon> = {
  "business-development": ChartLine,
  "it-advisory": Compass,
  "product-build": Layers,
  "personal-development": UsersRound,
};

export function WorkWithMe() {
  const copy = homeCopy.workWithMe;
  return (
    <Section tone="muted" aria-labelledby="wwm-title">
      <SectionHeading eyebrow={copy.eyebrow} title={<span id="wwm-title">{copy.title}</span>} lead={copy.lead} />

      <RevealGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {services.map((s) => {
          const Icon = icons[s.id] ?? Compass;
          return (
            <RevealItem key={s.id} as="article" className="touch-focus flex flex-col rounded-xl border border-border bg-card p-6">
              <Icon className="size-6 text-accent" />
              <h3 className="mt-5 text-lg font-semibold leading-snug">{s.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{s.description}</p>
              <p className="mt-4 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">For: </span>
                {s.forWho}
              </p>
            </RevealItem>
          );
        })}
      </RevealGroup>

      {/* Ways to engage */}
      <Reveal className="mt-8 rounded-xl border border-border bg-card p-6 sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <ol className="grid flex-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {engagementTypes.map((e) => (
              <li key={e.title}>
                <p className="text-sm font-semibold text-foreground">{e.title}</p>
                <p className="nums mt-0.5 text-xs font-medium text-accent">{e.duration}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{e.description}</p>
              </li>
            ))}
          </ol>
          <ButtonLink href="/contact?topic=Consulting" size="lg" className="shrink-0">
            Book a discovery call <ArrowRight />
          </ButtonLink>
        </div>
      </Reveal>
    </Section>
  );
}
