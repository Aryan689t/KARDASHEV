import { ResourceCard } from "@/components/cards/resource-card";
import { SectionHeading } from "@/components/layout/section-heading";
import type { ResourcePreview } from "@/types/content";

interface ResourcesSectionProps {
  items: ResourcePreview[];
  unavailable: boolean;
}

export function ResourcesSection({
  items,
  unavailable,
}: ResourcesSectionProps) {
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

        {unavailable ? (
          <div className="mt-10 border border-kardashev-black/15 bg-kardashev-white p-8 text-center text-sm text-[#595959]">
            Study resources are temporarily unavailable. Please visit the Study
            Resources page to retry.
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 border border-kardashev-black/15 bg-kardashev-white p-8 text-center text-sm text-[#595959]">
            No published study resources yet.
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((resource) => (
              <ResourceCard key={resource.slug} resource={resource} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
