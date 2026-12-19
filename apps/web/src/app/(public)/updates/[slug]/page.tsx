import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bell, ExternalLink } from "lucide-react";
import { UpdateCard } from "@/components/cards/update-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SectionHeading } from "@/components/layout/section-heading";
import {
  getRelatedUpdates,
  getUpdateBySlug,
  PLACEHOLDER_UPDATES_LIST,
} from "@/data/updates-placeholders";

interface UpdateDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return PLACEHOLDER_UPDATES_LIST.map((update) => ({
    slug: update.slug,
  }));
}

export async function generateMetadata({
  params,
}: UpdateDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const update = getUpdateBySlug(slug);
  if (!update) {
    return { title: "Update Not Found" };
  }
  return {
    title: update.title,
    description: update.summary,
  };
}

export default async function UpdateDetailPage({
  params,
}: UpdateDetailPageProps) {
  const { slug } = await params;
  const update = getUpdateBySlug(slug);

  if (!update) {
    notFound();
  }

  const related = getRelatedUpdates(update.slug, update.category);

  return (
    <>
      <article className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Updates", href: "/updates" },
              {
                label: update.category,
                href: `/updates?category=${encodeURIComponent(update.category)}`,
              },
              { label: update.title },
            ]}
          />

          <header className="mt-8 space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#595959]">
              <span className="inline-flex items-center gap-1 bg-kardashev-black px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-white">
                <Bell className="h-3 w-3" aria-hidden="true" />
                {update.organization}
              </span>
              <span className="border border-kardashev-black/15 bg-kardashev-white px-2.5 py-1 font-medium text-kardashev-black">
                {update.category}
              </span>
              {update.isExpired && (
                <span className="border border-kardashev-black/30 bg-kardashev-white px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-black">
                  Expired Notification
                </span>
              )}
              <span>{update.publishedAt}</span>
            </div>

            <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-kardashev-black sm:text-4xl">
              {update.title}
            </h1>

            <p className="text-sm text-[#595959]">
              Examination: <strong className="text-kardashev-black">{update.examName}</strong>{" "}
              • Last updated: {update.lastUpdatedAt}
            </p>
          </header>

          {update.isExpired && (
            <div
              role="note"
              className="mt-6 border border-kardashev-black bg-kardashev-white px-5 py-4 text-sm text-kardashev-black"
            >
              <strong>Historical Reference:</strong> This notification is marked
              as expired. It remains accessible for archival reference only.
            </div>
          )}

          <div className="mt-8 space-y-8">
            <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
              <h2 className="font-display text-lg font-semibold text-kardashev-black">
                Overview
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#595959]">
                {update.summary}
              </p>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#595959]">
                {update.details.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </section>

            {update.importantDates && update.importantDates.length > 0 && (
              <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
                <h2 className="font-display text-lg font-semibold text-kardashev-black">
                  Important Dates
                </h2>
                <dl className="mt-4 divide-y divide-kardashev-black/10 text-sm">
                  {update.importantDates.map((item) => (
                    <div
                      key={item.label}
                      className="flex justify-between gap-4 py-2.5"
                    >
                      <dt className="text-[#595959]">{item.label}</dt>
                      <dd className="font-medium text-kardashev-black">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {update.eligibilitySummary && (
              <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
                <h2 className="font-display text-lg font-semibold text-kardashev-black">
                  Eligibility Summary
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#595959]">
                  {update.eligibilitySummary}
                </p>
              </section>
            )}

            {!update.importantDates &&
              !update.eligibilitySummary &&
              !update.officialUrl &&
              !update.applicationUrl && (
                <section className="border border-kardashev-black/15 bg-kardashev-white p-6 text-sm text-[#595959]">
                  <p className="font-medium text-kardashev-black">
                    Official Verification Pending (Illustrative Placeholder)
                  </p>
                  <p className="mt-1">
                    Important dates, eligibility criteria, application links, and
                    official source URLs will appear here only after direct
                    verification against official commission releases.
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

              <div className="flex flex-wrap gap-3">
                {update.applicationUrl && (
                  <a
                    href={update.applicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-kardashev-black/20 bg-kardashev-white px-4 py-2 text-sm font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
                  >
                    <span>Application Portal</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                {update.officialUrl && (
                  <a
                    href={update.officialUrl}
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
        </div>
      </article>

      <section className="bg-kardashev-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <SectionHeading
            eyebrow="More Announcements"
            title="Related Updates"
            actionLabel="All Updates"
            actionHref="/updates"
          />

          <div className="mt-10 flex flex-col gap-4">
            {related.map((item) => (
              <UpdateCard key={item.slug} update={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
