import * as React from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/ui/reveal";

interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  /** Use the muted band background to separate sections. */
  tone?: "default" | "muted";
  /** Skip the inner width container (for full-bleed content). */
  bleed?: boolean;
}

/** A page section with the site's compact vertical rhythm and width container. */
export function Section({ className, tone = "default", bleed = false, children, ...props }: SectionProps) {
  return (
    <section
      className={cn("section-y", tone === "muted" && "bg-[color-mix(in_oklab,var(--muted)_55%,var(--background))]", className)}
      {...props}
    >
      {bleed ? children : <div className="container-site">{children}</div>}
    </section>
  );
}

interface SectionHeadingProps {
  eyebrow?: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  align?: "left" | "center";
  /** Rendered on the right of the heading on wide screens (e.g. a "View all" link). */
  action?: React.ReactNode;
  as?: "h1" | "h2";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "left",
  action,
  as: Tag = "h2",
  className,
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <Reveal
      className={cn(
        "mb-8 flex flex-col gap-5 sm:mb-10 md:flex-row md:items-end md:justify-between",
        centered && "items-center text-center md:flex-col md:items-center",
        className
      )}
    >
      <div className={cn("max-w-2xl", centered && "mx-auto")}>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <Tag className="text-3xl font-semibold leading-[1.12] text-foreground sm:text-4xl lg:text-[2.75rem]">{title}</Tag>
        {lead && <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Reveal>
  );
}
