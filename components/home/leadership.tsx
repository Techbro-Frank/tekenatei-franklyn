import { ArrowUpRight, MapPin } from "lucide-react";
import { currentRoles, formatDuration, formatYearMonth, homeCopy } from "@/lib/content";
import { Section, SectionHeading } from "@/components/ui/section";
import { RevealGroup, RevealItem } from "@/components/ui/reveal";
import { Badge } from "@/components/ui/badge";

const ROLE_ORDER = ["anli-lead-pm", "avac-procurement-operations", "caades-it-bd"];
const roles = [...currentRoles].sort((a, b) => ROLE_ORDER.indexOf(a.id) - ROLE_ORDER.indexOf(b.id));

/** "AVAC Horizons" → "AH"; single words use their first two letters ("Anli" → "AN"). */
function initials(name: string) {
  const words = name.split(/\s+/);
  const letters = words.length > 1 ? words.map((w) => w[0]).join("") : name.slice(0, 2);
  return letters.slice(0, 2).toUpperCase();
}

export function Leadership() {
  const copy = homeCopy.leadership;
  return (
    <Section tone="muted" aria-labelledby="leadership-title">
      <SectionHeading eyebrow={copy.eyebrow} title={<span id="leadership-title">{copy.title}</span>} lead={copy.lead} />

      <RevealGroup className="grid gap-5 lg:grid-cols-3">
        {roles.map((role) => (
          <RevealItem
            key={role.id}
            as="article"
            className="touch-focus group flex flex-col rounded-xl border border-border bg-card p-6 transition-[border-color,box-shadow,transform] duration-500 ease-[var(--ease-executive)] hover:-translate-y-1 hover:border-[color-mix(in_oklab,var(--accent)_55%,var(--border))] hover:shadow-elevated sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <span
                aria-hidden
                className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted font-display text-base font-semibold text-accent"
              >
                {initials(role.company.name)}
              </span>
              <span className="pt-1 text-right text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                {role.company.industry}
              </span>
            </div>

            <p className="mt-6 text-sm font-medium text-accent">{role.title}</p>
            <h3 className="mt-1 text-2xl font-semibold leading-tight">{role.company.name}</h3>
            {role.company.legalName && role.company.legalName !== role.company.name && (
              <p className="mt-1 text-xs text-muted-foreground">{role.company.legalName}</p>
            )}
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" />
              {role.company.region ?? role.company.location}
            </p>

            <p className="mt-5 flex-1 text-[0.95rem] leading-relaxed text-muted-foreground">{role.summary}</p>

            <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Key skills">
              {role.skills.slice(0, 3).map((s) => (
                <li key={s}>
                  <Badge variant="outline">{s}</Badge>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4 text-sm">
              <span className="nums text-muted-foreground">
                Since {formatYearMonth(role.start)} · {formatDuration(role.start, role.end)}
              </span>
              {role.company.url && (
                <a
                  href={role.company.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit the ${role.company.urlLabel ?? role.company.name} website`}
                  className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-accent"
                >
                  {role.company.urlLabel ?? "Visit"} <ArrowUpRight className="size-4" />
                </a>
              )}
            </div>
          </RevealItem>
        ))}
      </RevealGroup>
    </Section>
  );
}
