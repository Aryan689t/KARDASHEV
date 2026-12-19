import type { Metadata } from "next";
import { AboutHeroSection } from "@/components/about/about-hero-section";
import { DigitalPresenceSection } from "@/components/about/digital-presence-section";
import { EducatorProfileSection } from "@/components/about/educator-profile-section";
import { VisionMissionSection } from "@/components/about/vision-mission-section";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about Kardashev SK Academy, Satender Sir, and our structured approach to UPSC Civil Services and State PCS preparation.",
};

export default function AboutPage() {
  return (
    <>
      <AboutHeroSection />
      <EducatorProfileSection />
      <VisionMissionSection />
      <DigitalPresenceSection />
    </>
  );
}
