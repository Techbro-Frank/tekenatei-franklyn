import { Hero } from "@/components/home/hero";
import { AboutIntro } from "@/components/home/about-intro";
import { Leadership } from "@/components/home/leadership";
import { Pillars } from "@/components/home/pillars";
import { Toolkit } from "@/components/home/toolkit";
import { SelectedWork } from "@/components/home/selected-work";
import { Interests } from "@/components/home/interests";
import { Vision } from "@/components/home/vision";
import { WorkWithMe } from "@/components/home/work-with-me";

export default function HomePage() {
  return (
    <>
      <Hero />
      <AboutIntro />
      <Leadership />
      <Pillars />
      <Toolkit />
      <SelectedWork />
      <Interests />
      <Vision />
      <WorkWithMe />
    </>
  );
}
