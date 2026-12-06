import * as React from "react";
import { Reveal } from "@/components/ui/reveal";

interface PageHeaderProps {
  eyebrow: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  id?: string;
  children?: React.ReactNode;
}

/** Standard top-of-page header for inner pages (clears the fixed navbar). */
export function PageHeader({ eyebrow, title, lead, id = "page-title", children }: PageHeaderProps) {
  return (
    <section aria-labelledby={id} className="bg-spotlight relative overflow-hidden pb-10 pt-28 lg:pb-14 lg:pt-36">
      <div className="container-site">
        <Reveal>
          <p className="eyebrow">{eyebrow}</p>
          <h1
            id={id}
            className="mt-4 max-w-4xl text-[2.3rem] font-semibold leading-[1.08] tracking-[-0.02em] sm:text-5xl lg:text-[3.5rem]"
          >
            {title}
          </h1>
          {lead && <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">{lead}</p>}
        </Reveal>
        {children}
      </div>
    </section>
  );
}
