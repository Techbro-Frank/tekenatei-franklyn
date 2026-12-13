import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/metadata";
import { skillFields } from "@/lib/content/skills";
import { PageHeader } from "@/components/ui/page-header";
import { SkillExplorer } from "@/components/skills/skill-explorer";

export const metadata: Metadata = generatePageMetadata({
  title: "Skills",
  description:
    "Skills of Tekenatei Franklyn: full stack engineering (React, Next.js, TypeScript, NestJS, PostgreSQL, Python, C, Linux, Docker), AI and cybersecurity, product and project management, business development, operations and leadership.",
});

const total = skillFields.reduce((n, f) => n + f.categories.reduce((m, c) => m + c.skills.length, 0), 0);

export default function SkillsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Skills"
        title="Full stack, and the full business around it."
        lead="I write the code, lead the product and run the operations behind it. Here is the toolkit, field by field, with links to the work that proves it."
      >
        <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-4 border-t sm:gap-x-12 border-border pt-6">
          {[
            { k: "Fields", v: skillFields.length },
            { k: "Skills & tools", v: `${total}+` },
            { k: "Companies", v: 3 },
          ].map((s) => (
            <div key={s.k}>
              <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{s.k}</dt>
              <dd className="nums mt-1 font-display text-3xl font-semibold text-foreground">{s.v}</dd>
            </div>
          ))}
        </dl>
      </PageHeader>

      <section aria-label="Skills by field" className="pb-16 lg:pb-24">
        <div className="container-site">
          <SkillExplorer />
        </div>
      </section>
    </>
  );
}
