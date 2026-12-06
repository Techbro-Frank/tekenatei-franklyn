import { aboutCopy } from "@/lib/content";
import { Section, SectionHeading } from "@/components/ui/section";
import { RevealGroup, RevealItem } from "@/components/ui/reveal";

export function Principles() {
  const copy = aboutCopy.principles;
  return (
    <Section tone="muted" aria-labelledby="principles-title">
      <SectionHeading eyebrow={copy.eyebrow} title={<span id="principles-title">{copy.title}</span>} />
      <RevealGroup as="ol" className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {copy.items.map((p, i) => (
          <RevealItem key={p.title} as="li" className="border-t border-border pt-5">
            <span aria-hidden className="nums font-display text-sm font-semibold text-accent">
              0{i + 1}
            </span>
            <h3 className="mt-2 text-xl font-semibold">{p.title}</h3>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">{p.text}</p>
          </RevealItem>
        ))}
      </RevealGroup>
    </Section>
  );
}
