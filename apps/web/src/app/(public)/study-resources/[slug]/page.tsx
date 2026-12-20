import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import { ResourceCard } from "@/components/cards/resource-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SectionHeading } from "@/components/layout/section-heading";
import {
  getPublishedResourceBySlug,
  listPublishedResources,
} from "@/services/resources.service";
import type { ResourcePreview } from "@/types/content";

export const dynamic = "force-dynamic";

interface ResourceDetailPageProps {
  params: Promise<{ slug: string }>;
}

function isSafeHttpUrl(url: string): boolean {
  return url.startsWith("https://") || url.startsWith("http://");
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "Published";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export async function generateMetadata({
  params,
}: ResourceDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const resource = await getPublishedResourceBySlug(slug);
    if (!resource) {
      return { title: "Resource Not Found" };
    }
    return {
      title: resource.title,
      description: resource.description ?? undefined,
      openGraph: {
        title: resource.title,
        description: resource.description ?? undefined,
        type: "article",
      },
    };
  } catch {
    return { title: "Study Resources" };
  }
}

export default async function ResourceDetailPage({
  params,
}: ResourceDetailPageProps) {
  const { slug } = await params;

  let resource = null;
  try {
    resource = await getPublishedResourceBySlug(slug);
  } catch {
    resource = null;
  }

  if (!resource) {
    notFound();
  }

  const primaryCategory = resource.categories[0]?.category;
  const resolvedUrl = resource.downloadUrl ?? resource.filePath;
  const safeHref = isSafeHttpUrl(resolvedUrl) ? resolvedUrl : undefined;
  const formatLabel =
    resource.fileType === "application/pdf" ? "PDF" : "External Link";

  let relatedCards: ResourcePreview[] = [];
  try {
    const relatedRes = await listPublishedResources({
      category: primaryCategory?.slug,
      limit: 4,
      sort: "latest",
    });
    relatedCards = relatedRes.items
      .filter((item) => item.slug !== resource.slug)
      .slice(0, 3)
      .map((item) => {
        const targetUrl = item.downloadUrl ?? item.filePath;
        return {
          slug: item.slug,
          title: item.title,
          subject: item.categories[0]?.category.name ?? "Study Resource",
          description: item.description ?? "",
          format: item.fileType === "application/pdf" ? "PDF" : "LINK",
          fileUrl: isSafeHttpUrl(targetUrl) ? targetUrl : undefined,
        };
      });
  } catch {
    relatedCards = [];
  }

  return (
    <>
      <article className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Study Resources", href: "/study-resources" },
              ...(primaryCategory
                ? [
                    {
                      label: primaryCategory.name,
                      href: `/study-resources?category=${encodeURIComponent(primaryCategory.slug)}`,
                    },
                  ]
                : []),
              { label: resource.title },
            ]}
          />

          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="space-y-6 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#595959]">
                {resource.categories.map(({ category }) => (
                  <span
                    key={category.id}
                    className="bg-kardashev-black px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-white"
                  >
                    {category.name}
                  </span>
                ))}
                <span className="border border-kardashev-black/15 bg-kardashev-white px-2.5 py-1 font-medium text-kardashev-black">
                  {formatLabel}
                </span>
                <span>{formatDate(resource.publishedAt)}</span>
                <span>• By {resource.uploader.fullName}</span>
              </div>

              <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-kardashev-black sm:text-4xl">
                {resource.title}
              </h1>

              {resource.description && (
                <p className="text-base leading-relaxed text-[#595959] sm:text-lg">
                  {resource.description}
                </p>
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
              aria-label="Resource access details"
              className="border border-kardashev-black/15 bg-kardashev-white p-6 lg:col-span-4"
            >
              <div className="flex items-center gap-2 text-kardashev-black">
                <FileText className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold">
                  Resource Details
                </h2>
              </div>

              <dl className="mt-5 space-y-3 border-y border-kardashev-black/10 py-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#595959]">Format</dt>
                  <dd className="font-medium text-kardashev-black">
                    {formatLabel}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#595959]">Label</dt>
                  <dd className="truncate text-right font-medium text-kardashev-black">
                    {resource.fileName}
                  </dd>
                </div>
                {resource.fileSize !== null && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#595959]">Size</dt>
                    <dd className="font-medium text-kardashev-black">
                      {Math.max(1, Math.round(resource.fileSize / 1024))} KB
                    </dd>
                  </div>
                )}
              </dl>

              <div className="mt-5">
                {safeHref ? (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 bg-kardashev-black px-5 py-3 text-sm font-medium text-kardashev-white transition-colors hover:bg-kardashev-black/85"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {resource.fileType === "application/pdf"
                        ? "Open / Download PDF"
                        : "Open Reference Link"}
                    </span>
                  </a>
                ) : (
                  <p className="text-xs text-[#595959]">
                    No valid external URL is attached to this resource.
                  </p>
                )}
              </div>
            </aside>
          </div>
        </div>
      </article>

      {relatedCards.length > 0 && (
        <section className="bg-kardashev-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <SectionHeading
              eyebrow="More Material"
              title="Related Study Resources"
              actionLabel="All Study Resources"
              actionHref="/study-resources"
            />

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedCards.map((item) => (
                <ResourceCard key={item.slug} resource={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
