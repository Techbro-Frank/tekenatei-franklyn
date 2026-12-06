import { aboutCopy } from "@/lib/content";
import { Section, SectionHeading } from "@/components/ui/section";
import { RevealGroup, RevealItem } from "@/components/ui/reveal";

export function Capabilities() {
  const copy = aboutCopy.skills;
  return (
    <Section tone="muted" aria-labelledby="skills-title">
      <SectionHeading eyebrow={copy.eyebrow} title={<span id="skills-title">{copy.title}</span>} />
      <RevealGroup className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {copy.groups.map((g) => (
          <RevealItem key={g.title} className="bg-card p-6">
            <h3 className="text-lg font-semibold">{g.title}</h3>
            <span aria-hidden className="rule-accent mt-3 block w-10" />
            <ul className="mt-4 space-y-2.5">
              {g.items.map((item) => (
                <li key={item} className="text-sm text-muted-foreground">
                  {item}
                </li>
              ))}
            </ul>
          </RevealItem>
        ))}
      </RevealGroup>
    </Section>
  );
}
