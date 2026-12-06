import { Quote } from "lucide-react";
import { homeCopy, profile } from "@/lib/content";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/reveal";

/**
 * The emotional centre of the page. Always rendered in the Executive palette
 * (deep navy & gold) so it reads as a deliberate "chapter break" in every theme.
 */
export function Vision() {
  const copy = homeCopy.vision;
  return (
    <section
      data-theme="executive"
      aria-labelledby="vision-title"
      className="bg-spotlight section-y relative overflow-hidden bg-[color-mix(in_oklab,var(--background)_72%,black)] text-foreground"
    >
      {/* Large decorative monogram */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-6 -top-10 select-none font-display text-[14rem] font-semibold leading-none text-[color-mix(in_oklab,var(--accent)_7%,transparent)] sm:text-[20rem] lg:-right-4 lg:text-[26rem]"
      >
        TF
      </span>

      <div className="container-site relative">
        <Reveal className="max-w-3xl">
          <p className="eyebrow mb-6">{copy.eyebrow}</p>
          <Quote aria-hidden className="mb-4 size-8 text-accent" />
          <h2 id="vision-title" className="text-[1.75rem] font-medium italic leading-[1.25] sm:text-4xl lg:text-[2.6rem]">
            {copy.quote}
          </h2>
          <p className="mt-6 font-display text-lg text-accent">— {profile.name}</p>
        </Reveal>

        <div className="mt-12 h-px w-full bg-gradient-to-r from-[color-mix(in_oklab,var(--accent)_70%,transparent)] via-border to-transparent lg:mt-16" />

        <p className="mt-8 text-sm text-muted-foreground">{copy.lead}</p>
        <RevealGroup as="ol" className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {profile.aspirations.map((a, i) => (
            <RevealItem key={a.title} as="li" className="relative">
              <span aria-hidden className="nums font-display text-3xl font-semibold text-accent">
                0{i + 1}
              </span>
              <h3 className="mt-3 text-xl font-semibold">{a.title}</h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">{a.text}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
