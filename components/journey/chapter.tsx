import type { Chapter as ChapterData } from "@/lib/content";
import { Reveal } from "@/components/ui/reveal";

export function Chapter({ chapter, index }: { chapter: ChapterData; index: number }) {
  const number = String(index + 1).padStart(2, "0");
  return (
    <article
      id={chapter.id}
      aria-labelledby={`${chapter.id}-title`}
      className="scroll-mt-24 border-t border-border py-10 first:border-t-0 sm:py-12 lg:scroll-mt-28 lg:py-14"
    >
      <div className="grid gap-5 lg:grid-cols-[220px_1fr] lg:gap-14">
        {/* Year marker: pinned beside the text on desktop */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Chapter {number}</p>
          <p className="nums mt-1 font-display text-2xl font-semibold text-accent sm:text-3xl">{chapter.years}</p>
          <span aria-hidden className="rule-accent mt-4 hidden w-16 lg:block" />
        </div>

        <Reveal className="max-w-[68ch]">
          <h2 id={`${chapter.id}-title`} className="text-[1.9rem] font-semibold leading-tight sm:text-4xl">
            {chapter.title}
          </h2>
          <div className="mt-6 space-y-5 text-[1.04rem] leading-[1.8] text-muted-foreground">
            {chapter.blocks.map((block, i) => {
              if (typeof block === "string") {
                return (
                  <p key={i} className={i === 0 ? "text-foreground" : undefined}>
                    {block}
                  </p>
                );
              }
              if ("quote" in block) {
                return (
                  <blockquote
                    key={i}
                    className="my-8 border-l-2 border-accent py-1 pl-5 font-display text-xl font-medium italic leading-snug text-foreground sm:pl-6 sm:text-2xl"
                  >
                    {block.quote}
                  </blockquote>
                );
              }
              return (
                <p key={i} className="flex flex-col font-display text-xl font-medium leading-snug text-foreground sm:text-[1.4rem]">
                  {block.lines.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </p>
              );
            })}
          </div>
        </Reveal>
      </div>
    </article>
  );
}
