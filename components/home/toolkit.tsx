import { ArrowRight } from "lucide-react";
import { toolkitRows } from "@/lib/content/skills";
import { Section, SectionHeading } from "@/components/ui/section";
import { Reveal } from "@/components/ui/reveal";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function Row({ items, reverse, duration }: { items: string[]; reverse?: boolean; duration: string }) {
  return (
    <div
      className={cn("marquee overflow-hidden", reverse && "marquee-reverse")}
      style={{ "--marquee-duration": duration } as React.CSSProperties}
    >
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <ul key={copy} data-copy={copy} aria-hidden={copy === 1 || undefined} className="flex shrink-0 gap-3 pr-3">
            {items.map((s) => (
              <li
                key={s}
                className="whitespace-nowrap rounded-full border border-border bg-card px-4 py-2 text-sm text-foreground transition-colors duration-200 hover:border-accent hover:text-accent sm:px-5 sm:py-2.5 sm:text-[0.95rem]"
              >
                {s}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

export function Toolkit() {
  return (
    <Section aria-labelledby="toolkit-title" className="pt-0!">
      <SectionHeading
        eyebrow="Skills"
        title={<span id="toolkit-title">Full stack, end to end.</span>}
        lead="Code, product, business and operations. The toolkit I bring to every role and project."
        action={
          <ButtonLink href="/skills" variant="secondary">
            Explore all skills <ArrowRight />
          </ButtonLink>
        }
      />
      <Reveal className="-mx-4 space-y-3 sm:-mx-6 lg:mx-0">
        <Row items={toolkitRows[0]} duration="50s" />
        <Row items={toolkitRows[1]} duration="58s" reverse />
      </Reveal>
    </Section>
  );
}
