import { BookOpen, Box, BrainCircuit, PenLine, Radar, ShieldCheck, type LucideIcon } from "lucide-react";
import { homeCopy, interests } from "@/lib/content";
import { Section, SectionHeading } from "@/components/ui/section";
import { RevealGroup, RevealItem } from "@/components/ui/reveal";
import { Badge } from "@/components/ui/badge";

/** Personal explorations. Long-term ambitions (group, foundation, public office) live in the Vision section. */
const SHOWN: Record<string, LucideIcon> = {
  "ai-engineering": BrainCircuit,
  cybersecurity: ShieldCheck,
  "military-tech": Radar,
  writing: PenLine,
  reading: BookOpen,
  cubing: Box,
};

export function Interests() {
  const copy = homeCopy.interests;
  const items = interests.filter((i) => i.id in SHOWN);
  return (
    <Section aria-labelledby="interests-title">
      <SectionHeading eyebrow={copy.eyebrow} title={<span id="interests-title">{copy.title}</span>} lead={copy.lead} />

      <RevealGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const Icon = SHOWN[item.id];
          return (
            <RevealItem
              key={item.id}
              as="article"
              className="touch-focus group rounded-xl border border-border bg-card p-6 transition-colors duration-300 hover:border-[color-mix(in_oklab,var(--accent)_55%,var(--border))]"
            >
              <div className="flex items-center justify-between">
                <Icon className="size-6 text-accent transition-transform duration-500 ease-[var(--ease-executive)] group-hover:-translate-y-0.5" />
                <Badge variant={item.stage === "Grounded" ? "accent" : "outline"}>{item.stage}</Badge>
              </div>
              <h3 className="mt-5 text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
            </RevealItem>
          );
        })}
      </RevealGroup>
    </Section>
  );
}
