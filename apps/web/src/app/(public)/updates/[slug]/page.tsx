import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bell, Calendar, ExternalLink } from "lucide-react";
import { UpdateCard } from "@/components/cards/update-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SectionHeading } from "@/components/layout/section-heading";
import {
  getPublishedUpdateBySlug,
  listPublishedUpdates,
} from "@/services/updates.service";
import type { ExamUpdatePreview } from "@/types/content";

export const dynamic = "force-dynamic";

interface UpdateDetailPageProps {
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
}: UpdateDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const update = await getPublishedUpdateBySlug(slug);
    if (!update) {
      return { title: "Update Not Found" };
    }
    return {
      title: update.title,
      description: update.description ?? undefined,
      openGraph: {
        title: update.title,
        description: update.description ?? undefined,
        type: "article",
      },
    };
  } catch {
    return { title: "UPSC & PCS Updates" };
  }
}

export default async function UpdateDetailPage({
  params,
}: UpdateDetailPageProps) {
  const { slug } = await params;

  let update = null;
  try {
    update = await getPublishedUpdateBySlug(slug);
  } catch {
    update = null;
  }

  if (!update) {
    notFound();
  }

  const primaryCategory = update.categories[0]?.category;
  const safeOfficialUrl =
    update.officialUrl && isSafeHttpUrl(update.officialUrl)
      ? update.officialUrl
      : undefined;
  const isExpired =
    update.deadline !== null &&
    new Date(update.deadline).getTime() < Date.now();

  let relatedCards: ExamUpdatePreview[] = [];
  try {
    const relatedRes = await listPublishedUpdates({
      category: primaryCategory?.slug,
      limit: 4,
      sort: "latest",
    });
    relatedCards = relatedRes.items
      .filter((item) => item.slug !== update.slug)
      .slice(0, 3)
      .map((item) => ({
        slug: item.slug,
        title: item.title,
        organization: item.organization ?? "Official Notice",
        publishedAt: formatDate(item.publishedAt),
        deadline: item.deadline
          ? `Deadline: ${formatDate(item.deadline)}`
          : undefined,
        officialUrl:
          item.officialUrl && isSafeHttpUrl(item.officialUrl)
            ? item.officialUrl
            : undefined,
        category: item.categories[0]?.category.name,
        summary: item.description ?? undefined,
        isExpired:
          item.deadline !== null &&
          new Date(item.deadline).getTime() < Date.now(),
      }));
  } catch {
    relatedCards = [];
  }

  return (
    <>
      <article className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Updates", href: "/updates" },
              ...(primaryCategory
                ? [
                    {
                      label: primaryCategory.name,
                      href: `/updates?category=${encodeURIComponent(primaryCategory.slug)}`,
                    },
                  ]
                : []),
              { label: update.title },
            ]}
          />

          <header className="mt-8 space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#595959]">
              {update.organization && (
                <span className="inline-flex items-center gap-1 bg-kardashev-black px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-white">
                  <Bell className="h-3 w-3" aria-hidden="true" />
                  {update.organization}
                </span>
              )}
              {update.categories.map(({ category }) => (
                <Link
                  key={category.id}
                  href={`/updates?category=${encodeURIComponent(category.slug)}`}
                  className="border border-kardashev-black/15 bg-kardashev-white px-2.5 py-1 font-medium text-kardashev-black hover:border-kardashev-black"
                >
                  {category.name}
                </Link>
              ))}
              {isExpired && (
                <span className="border border-kardashev-black/30 bg-kardashev-white px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-black">
                  Expired Notification
                </span>
              )}
              <span>Published {formatDate(update.publishedAt)}</span>
            </div>

            <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-kardashev-black sm:text-4xl">
              {update.title}
            </h1>

            <p className="text-xs text-[#595959]">
              Posted by {update.creator.fullName} · Last updated{" "}
              {formatDate(update.updatedAt)}
            </p>
          </header>

          {isExpired && (
            <div
              role="note"
              className="mt-6 border border-kardashev-black bg-kardashev-white px-5 py-4 text-sm text-kardashev-black"
            >
              <strong>Historical Reference:</strong> The application deadline
              for this notification has passed. It remains accessible for
              reference only.
            </div>
          )}

          <div className="mt-8 space-y-8">
            {(update.notificationDate || update.deadline) && (
              <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
                <h2 className="font-display text-lg font-semibold text-kardashev-black">
                  Key Dates
                </h2>
                <dl className="mt-4 divide-y divide-kardashev-black/10 text-sm">
                  {update.notificationDate && (
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="inline-flex items-center gap-1.5 text-[#595959]">
                        <Calendar className="h-4 w-4" aria-hidden="true" />
                        <span>Notification Date</span>
                      </dt>
                      <dd className="font-medium text-kardashev-black">
                        {formatDate(update.notificationDate)}
                      </dd>
                    </div>
                  )}
                  {update.deadline && (
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="inline-flex items-center gap-1.5 text-[#595959]">
                        <Calendar className="h-4 w-4" aria-hidden="true" />
                        <span>Application Deadline</span>
                      </dt>
                      <dd className="font-medium text-kardashev-black">
                        {formatDate(update.deadline)}
                      </dd>
                    </div>
                  )}
                </dl>
              </section>
            )}

            {update.description && (
              <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
                <h2 className="font-display text-lg font-semibold text-kardashev-black">
                  Overview, Eligibility &amp; Notes
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#262626]">
                  {update.description}
                </p>
              </section>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-kardashev-black/10 pt-6">
              <Link
                href="/updates"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-kardashev-black hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Updates</span>
              </Link>

              {safeOfficialUrl && (
                <a
                  href={safeOfficialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-kardashev-black px-5 py-2.5 text-sm font-medium text-kardashev-white transition-colors hover:bg-kardashev-black/85"
                >
                  <span>Official Source</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      </article>

      {relatedCards.length > 0 && (
        <section className="bg-kardashev-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <SectionHeading
              eyebrow="More Announcements"
              title="Related Updates"
              actionLabel="All Updates"
              actionHref="/updates"
            />

            <div className="mt-10 flex flex-col gap-4">
              {relatedCards.map((item) => (
                <UpdateCard key={item.slug} update={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
