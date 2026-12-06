import { ChartLine, CodeXml, Layers, Ship, type LucideIcon } from "lucide-react";
import { homeCopy, pillars, type PillarId } from "@/lib/content";
import { Section, SectionHeading } from "@/components/ui/section";
import { RevealGroup, RevealItem } from "@/components/ui/reveal";

const icons: Record<PillarId, LucideIcon> = {
  product: Layers,
  technology: CodeXml,
  business: ChartLine,
  operations: Ship,
};

export function Pillars() {
  const copy = homeCopy.pillars;
  return (
    <Section aria-labelledby="pillars-title">
      <SectionHeading eyebrow={copy.eyebrow} title={<span id="pillars-title">{copy.title}</span>} lead={copy.lead} />

      <RevealGroup className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2">
        {pillars.map((p, i) => {
          const Icon = icons[p.id];
          return (
            <RevealItem key={p.id} as="article" className="group relative bg-card p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-lg border border-border text-accent transition-colors duration-300 group-hover:border-accent group-hover:bg-[color-mix(in_oklab,var(--accent)_10%,transparent)]">
                  <Icon className="size-5" />
                </span>
                <span aria-hidden className="nums font-display text-sm text-muted-foreground">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-6 text-xl font-semibold sm:text-2xl">{p.title}</h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-muted-foreground">{p.description}</p>
              <ul className="mt-5 space-y-2">
                {p.points.map((pt) => (
                  <li key={pt} className="flex items-center gap-2.5 text-sm text-foreground">
                    <span aria-hidden className="h-px w-4 bg-accent" />
                    {pt}
                  </li>
                ))}
              </ul>
              {/* Gold underline that grows on hover */}
              <span
                aria-hidden
                className="touch-draw absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-accent transition-transform duration-500 ease-[var(--ease-executive)] group-hover:scale-x-100"
              />
            </RevealItem>
          );
        })}
      </RevealGroup>
    </Section>
  );
}
