import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownToLine, ArrowLeft, FileText } from "lucide-react";
import { ResourceCard } from "@/components/cards/resource-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SectionHeading } from "@/components/layout/section-heading";
import {
  getRelatedResources,
  getResourceBySlug,
  PLACEHOLDER_STUDY_RESOURCES,
} from "@/data/resources-placeholders";

interface ResourceDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return PLACEHOLDER_STUDY_RESOURCES.map((resource) => ({
    slug: resource.slug,
  }));
}

export async function generateMetadata({
  params,
}: ResourceDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const resource = getResourceBySlug(slug);
  if (!resource) {
    return { title: "Resource Not Found" };
  }
  return {
    title: resource.title,
    description: resource.description,
  };
}

export default async function ResourceDetailPage({
  params,
}: ResourceDetailPageProps) {
  const { slug } = await params;
  const resource = getResourceBySlug(slug);

  if (!resource) {
    notFound();
  }

  const related = getRelatedResources(resource.slug, resource.subject);

  return (
    <>
      <article className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Study Resources", href: "/study-resources" },
              {
                label: resource.subject,
                href: `/study-resources?subject=${encodeURIComponent(resource.subject)}`,
              },
              { label: resource.title },
            ]}
          />

          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="space-y-6 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#595959]">
                <span className="bg-kardashev-black px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-white">
                  {resource.subject}
                </span>
                <span className="border border-kardashev-black/15 bg-kardashev-white px-2.5 py-1 font-medium text-kardashev-black">
                  {resource.resourceType}
                </span>
                <span>{resource.uploadedAt}</span>
              </div>

              <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-kardashev-black sm:text-4xl">
                {resource.title}
              </h1>

              <p className="text-base leading-relaxed text-[#595959] sm:text-lg">
                {resource.description}
              </p>

              <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
                <h2 className="text-xs font-medium uppercase tracking-widest text-[#595959]">
                  Intended Examination Relevance
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {resource.relevantExams.map((exam) => (
                    <span
                      key={exam}
                      className="border border-kardashev-black/15 bg-kardashev-offwhite px-3 py-1 text-xs font-medium text-kardashev-black"
                    >
                      {exam}
                    </span>
                  ))}
                </div>
              </section>

              {resource.highlights && resource.highlights.length > 0 && (
                <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
                  <h2 className="font-display text-lg font-semibold text-kardashev-black">
                    What This Resource Covers
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#595959]">
                    {resource.highlights.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </section>
              )}

              <div className="pt-2">
                <Link
                  href="/study-resources"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-kardashev-black hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Study Resources</span>
                </Link>
              </div>
            </div>

            <aside
              aria-label="File details"
              className="border border-kardashev-black/15 bg-kardashev-white p-6 lg:col-span-4"
            >
              <div className="flex items-center gap-2 text-kardashev-black">
                <FileText className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold">
                  File Details
                </h2>
              </div>

              <dl className="mt-5 space-y-3 border-y border-kardashev-black/10 py-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#595959]">Format</dt>
                  <dd className="font-medium text-kardashev-black">
                    {resource.format}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#595959]">Topic</dt>
                  <dd className="text-right font-medium text-kardashev-black">
                    {resource.topic}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#595959]">Type</dt>
                  <dd className="font-medium text-kardashev-black">
                    {resource.resourceType}
                  </dd>
                </div>
                {resource.fileSizeLabel && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#595959]">Size</dt>
                    <dd className="font-medium text-kardashev-black">
                      {resource.fileSizeLabel}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="mt-5">
                {resource.fileUrl ? (
                  <a
                    href={resource.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="inline-flex w-full items-center justify-center gap-2 bg-kardashev-black px-5 py-3 text-sm font-medium text-kardashev-white transition-colors hover:bg-kardashev-black/85"
                  >
                    <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
                    <span>Download {resource.format}</span>
                  </a>
                ) : (
                  <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-4 text-xs leading-relaxed text-[#595959]">
                    <p className="font-medium text-kardashev-black">
                      Download Unavailable (Illustrative Placeholder)
                    </p>
                    <p className="mt-1">
                      No {resource.format} file is attached to this sample entry
                      yet. Download links will appear once uploaded via Supabase
                      Storage.
                    </p>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </article>

      <section className="bg-kardashev-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <SectionHeading
            eyebrow="More Material"
            title="Related Study Resources"
            actionLabel="All Study Resources"
            actionHref="/study-resources"
          />

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ResourceCard key={item.slug} resource={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
