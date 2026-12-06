import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/metadata";
import { chapters } from "@/lib/content";
import { ReadingProgress } from "@/components/journey/reading-progress";
import { JourneyHero } from "@/components/journey/journey-hero";
import { Chapter } from "@/components/journey/chapter";
import { JourneyClose } from "@/components/journey/journey-close";

export const metadata: Metadata = generatePageMetadata({
  title: "My Journey",
  description:
    "From Azuzuama and the creeks of Bayelsa to the boardroom: the story of Tekenatei Franklyn, a story of resilience, integrity, faith and the people who made it possible.",
});

export default function JourneyPage() {
  return (
    <>
      <ReadingProgress />
      <JourneyHero />
      <div className="container-site pb-8 lg:pb-12">
        {chapters.map((c, i) => (
          <Chapter key={c.id} chapter={c} index={i} />
        ))}
      </div>
      <JourneyClose />
    </>
  );
}
