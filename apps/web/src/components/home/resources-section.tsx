import { ResourceCard } from "@/components/cards/resource-card";
import { SectionHeading } from "@/components/layout/section-heading";
import { PLACEHOLDER_RESOURCES } from "@/data/home-placeholders";

export function ResourcesSection() {
  return (
    <section className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <SectionHeading
          eyebrow="Downloadable Notes"
          title="Study Resources"
          description="Subject-wise PDFs, revision sheets, and curated reference material for UPSC and State PCS preparation."
          actionLabel="Explore all resources"
          actionHref="/study-resources"
        />

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PLACEHOLDER_RESOURCES.map((resource) => (
            <ResourceCard key={resource.slug} resource={resource} />
          ))}
        </div>
      </div>
    </section>
  );
}
