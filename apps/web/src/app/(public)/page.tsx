import type { Metadata } from "next";
import { CurrentAffairsSection } from "@/components/home/current-affairs-section";
import { EducatorIntroSection } from "@/components/home/educator-intro-section";
import { FinalCtaSection } from "@/components/home/final-cta-section";
import { HeroSection } from "@/components/home/hero-section";
import { PracticeSection } from "@/components/home/practice-section";
import { ResourcesSection } from "@/components/home/resources-section";
import { UpdatesSection } from "@/components/home/updates-section";
import { VideosSection } from "@/components/home/videos-section";

export const metadata: Metadata = {
  title: {
    absolute: "Kardashev SK Academy | UPSC & State PCS Preparation",
  },
  description:
    "Think. Lead. Transform. Structured current affairs, study resources, video lectures, UPSC & State PCS updates, and MCQ practice.",
};

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <EducatorIntroSection />
      <CurrentAffairsSection />
      <VideosSection />
      <ResourcesSection />
      <UpdatesSection />
      <PracticeSection />
      <FinalCtaSection />
    </>
  );
}
