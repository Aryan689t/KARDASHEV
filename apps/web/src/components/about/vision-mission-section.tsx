import { SectionHeading } from "@/components/layout/section-heading";

const PILLARS = [
  {
    title: "Centralized Preparation",
    description:
      "Aspirants often switch between news portals, video platforms, and scattered PDFs. Kardashev brings structured study resources, current affairs, and video lectures into one coherent platform.",
  },
  {
    title: "Open-Access Foundation",
    description:
      "Core educational articles, study PDFs, examination updates, and MCQ practice are accessible to students without requiring an account or paywall.",
  },
  {
    title: "Exam-Oriented Clarity",
    description:
      "Every module is organized around UPSC CSE and State PCS syllabus relevance, prioritizing readability, conceptual depth, and distraction-free study.",
  },
];

export function VisionMissionSection() {
  return (
    <section className="bg-kardashev-black text-kardashev-white">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <SectionHeading
          dark
          eyebrow="Vision & Mission"
          title="A reliable digital learning destination for civil services aspirants."
          description="Our goal is to build an enduring, well-organized educational publication rather than a generic coaching portal."
        />

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {PILLARS.map((pillar) => (
            <div
              key={pillar.title}
              className="border border-kardashev-white/15 p-6"
            >
              <h3 className="font-display text-lg font-semibold tracking-tight text-kardashev-white">
                {pillar.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-kardashev-white/75">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
