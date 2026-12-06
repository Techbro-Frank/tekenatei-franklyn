import { Award, GraduationCap } from "lucide-react";
import { aboutCopy, profile } from "@/lib/content";
import { Section, SectionHeading } from "@/components/ui/section";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/reveal";
import { Badge } from "@/components/ui/badge";

export function Credentials() {
  const copy = aboutCopy.credentials;
  return (
    <Section aria-labelledby="credentials-title">
      <SectionHeading eyebrow={copy.eyebrow} title={<span id="credentials-title">{copy.title}</span>} lead={profile.certificationsNote} />

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.6fr] lg:items-start">
        {/* Education */}
        <Reveal className="flex flex-col gap-5">
          {profile.education.map((e) => (
            <article
              key={e.institution}
              className="relative overflow-hidden rounded-xl border border-[color-mix(in_oklab,var(--accent)_45%,var(--border))] bg-card p-6 sm:p-7"
            >
              <GraduationCap aria-hidden className="size-7 text-accent" />
              <p className="nums mt-5 text-xs font-medium text-muted-foreground">{e.period}</p>
              <h3 className="mt-1 text-xl font-semibold leading-snug">{e.qualification}</h3>
              <p className="mt-1 text-[0.95rem] text-foreground">{e.institution}</p>
              {e.honours && (
                <p className="mt-5 inline-flex items-center gap-2 rounded-md bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] px-3 py-2 text-sm font-medium text-accent">
                  <Award className="size-4" /> {e.honours}
                </p>
              )}
              {e.activities.length > 0 && (
                <ul className="mt-4 space-y-1.5">
                  {e.activities.map((a) => (
                    <li key={a} className="text-sm text-muted-foreground">
                      {a}
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </Reveal>

        {/* Certifications */}
        <RevealGroup as="ul" className="grid gap-3 sm:grid-cols-2" gap={0.05}>
          {profile.certifications.map((c) => (
            <RevealItem
              key={c.title}
              as="li"
              className="touch-focus flex flex-col rounded-xl border border-border bg-card p-5 transition-colors hover:border-[color-mix(in_oklab,var(--accent)_45%,var(--border))]"
            >
              <div className="flex items-center justify-between gap-3">
                <Badge variant="outline">{c.area}</Badge>
                {c.year && <span className="nums text-xs text-muted-foreground">{c.year}</span>}
              </div>
              <h3 className="mt-3 font-sans text-[0.95rem] font-semibold leading-snug text-foreground">{c.title}</h3>
              <p className="mt-1 text-sm text-accent">{c.issuer}</p>
            </RevealItem>
          ))}
          <RevealItem
            as="li"
            className="flex flex-col justify-center rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground"
          >
            <p className="font-medium text-foreground">More in progress</p>
            <p className="mt-1">Continually adding to this list: AI engineering and security are next.</p>
          </RevealItem>
        </RevealGroup>
      </div>
    </Section>
  );
}
