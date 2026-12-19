import type { Metadata } from "next";
import Link from "next/link";
import { ResourceCard } from "@/components/cards/resource-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ResourceFilters } from "@/components/resources/resource-filters";
import {
  PLACEHOLDER_STUDY_RESOURCES,
  RESOURCE_SUBJECTS,
  RESOURCE_TYPES,
} from "@/data/resources-placeholders";

export const metadata: Metadata = {
  title: "Study Resources",
  description:
    "Downloadable notes, study guides, and reference materials organized by subject for UPSC CSE and State PCS preparation.",
};

interface StudyResourcesPageProps {
  searchParams: Promise<{
    subject?: string;
    type?: string;
    q?: string;
  }>;
}

export default async function StudyResourcesPage({
  searchParams,
}: StudyResourcesPageProps) {
  const resolved = await searchParams;
  const activeSubject = RESOURCE_SUBJECTS.find(
    (item) => item === resolved.subject
  );
  const activeType = RESOURCE_TYPES.find((item) => item === resolved.type);
  const activeQuery = resolved.q?.trim() || undefined;

  const filtered = PLACEHOLDER_STUDY_RESOURCES.filter((resource) => {
    if (activeSubject && resource.subject !== activeSubject) return false;
    if (activeType && resource.resourceType !== activeType) return false;
    if (activeQuery) {
      const needle = activeQuery.toLowerCase();
      const haystack =
        `${resource.title} ${resource.subject} ${resource.topic} ${resource.description}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  return (
    <section className="bg-kardashev-offwhite">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Study Resources" },
          ]}
        />

        <div className="mt-8 max-w-3xl">
          <p className="font-serif text-lg italic text-[#595959]">
            Notes, Guides &amp; Reference Material
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
            Study Resources
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#595959] sm:text-lg">
            Subject-wise PDFs, revision sheets, and curated reference material
            for UPSC CSE and State PCS preparation.
          </p>
        </div>

        <p className="mt-6 border border-kardashev-black/15 bg-kardashev-white px-4 py-3 text-xs text-[#595959]">
          Illustrative sample dataset: Resource entries below demonstrate
          subject organization and filtering. No PDF files are attached to
          illustrative entries until uploaded via Supabase Storage.
        </p>

        <div className="mt-8">
          <ResourceFilters
            activeSubject={activeSubject}
            activeType={activeType}
            activeQuery={activeQuery}
          />
        </div>

        {filtered.length === 0 ? (
          <div className="mt-12 border border-kardashev-black/15 bg-kardashev-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-kardashev-black">
              No study resources match your current filter.
            </p>
            <p className="mt-2 text-sm text-[#595959]">
              Try clearing your search or selecting another subject or resource
              type.
            </p>
            <Link
              href="/study-resources"
              className="mt-6 inline-block border border-kardashev-black px-4 py-2 text-sm font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
            >
              Reset filters
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((resource) => (
              <ResourceCard key={resource.slug} resource={resource} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
