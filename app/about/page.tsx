import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/metadata";
import { AboutHero } from "@/components/about/about-hero";
import { Principles } from "@/components/about/principles";
import { ExperienceTimeline } from "@/components/about/experience-timeline";
import { Capabilities } from "@/components/about/capabilities";
import { Credentials } from "@/components/about/credentials";
import { BeyondWork } from "@/components/about/beyond-work";

export const metadata: Metadata = generatePageMetadata({
  title: "About",
  description:
    "Tekenatei Franklyn: Lead Product Manager at Anli, Procurement & Operations Manager at AVAC Horizons, and IT & Business Development at CAADES Group. Experience, principles, capabilities and credentials.",
});

export default function AboutPage() {
  return (
    <>
      <AboutHero />
      <Principles />
      <ExperienceTimeline />
      <Capabilities />
      <Credentials />
      <BeyondWork />
    </>
  );
}
