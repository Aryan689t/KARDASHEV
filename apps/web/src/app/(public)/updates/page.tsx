import type { Metadata } from "next";
import Link from "next/link";
import { UpdateCard } from "@/components/cards/update-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { UpdateFilters } from "@/components/updates/update-filters";
import {
  listPublicUpdateCategories,
  listPublishedUpdates,
} from "@/services/updates.service";
import type { ArticleCategoryDto } from "@/types/articles";
import type { ExamUpdatePreview } from "@/types/content";
import type { PublishedUpdateSummaryDto } from "@/types/updates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "UPSC & PCS Updates",
  description:
    "Official examination notifications, schedules, admit cards, and result updates for UPSC and State PCS aspirants.",
};

interface UpdatesPageProps {
  searchParams: Promise<{
    category?: string;
    q?: string;
    sort?: string;
    page?: string;
  }>;
}

const PAGE_SIZE = 10;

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

function buildPageUrl(params: {
  category?: string;
  q?: string;
  sort?: "latest" | "older";
  page: number;
}) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.sort && params.sort !== "latest") sp.set("sort", params.sort);
  if (params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/updates?${qs}` : "/updates";
}

function toExamUpdatePreview(
  item: PublishedUpdateSummaryDto
): ExamUpdatePreview {
  const safeUrl =
    item.officialUrl && isSafeHttpUrl(item.officialUrl)
      ? item.officialUrl
      : undefined;
  const isExpired =
    item.deadline !== null && new Date(item.deadline).getTime() < Date.now();

  return {
    slug: item.slug,
    title: item.title,
    organization: item.organization ?? "Official Notice",
    publishedAt: formatDate(item.publishedAt),
    deadline: item.deadline ? `Deadline: ${formatDate(item.deadline)}` : undefined,
    officialUrl: safeUrl,
    category: item.categories[0]?.category.name,
    summary: item.description ?? undefined,
    isExpired,
  };
}

export default async function UpdatesPage({ searchParams }: UpdatesPageProps) {
  const resolved = await searchParams;
  const activeCategorySlug = resolved.category?.trim() || undefined;
  const activeQuery = resolved.q?.trim() || undefined;
  const activeSort: "latest" | "older" =
    resolved.sort === "older" ? "older" : "latest";
  const parsedPage = Number(resolved.page ?? "1");
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage >= 1
      ? Math.floor(parsedPage)
      : 1;

  let categories: ArticleCategoryDto[] = [];
  let cards: ExamUpdatePreview[] = [];
  let totalPages = 1;
  let backendUnavailable = false;

  try {
    const [catRes, updatesRes] = await Promise.all([
      listPublicUpdateCategories(),
      listPublishedUpdates({
        page: currentPage,
        limit: PAGE_SIZE,
        category: activeCategorySlug,
        q: activeQuery,
        sort: activeSort,
      }),
    ]);

    categories = catRes;
    totalPages = updatesRes.pagination.totalPages;
    cards = updatesRes.items.map(toExamUpdatePreview);
  } catch {
    backendUnavailable = true;
  }

  return (
    <>
      <section className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Updates" }]}
          />

          <div className="mt-8 max-w-3xl">
            <p className="font-serif text-lg italic text-[#595959]">
              Announcements &amp; Schedules
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
              UPSC &amp; PCS Updates
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#595959] sm:text-lg">
              Examination notifications, schedules, admit cards, and result
              announcements verified against official commission releases.
            </p>
          </div>

          <div className="mt-8">
            <UpdateFilters
              categories={categories}
              activeCategorySlug={activeCategorySlug}
              activeQuery={activeQuery}
              activeSort={activeSort}
            />
          </div>
        </div>
      </section>

      <section className="bg-kardashev-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
          {backendUnavailable ? (
            <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-10 text-center">
              <p className="font-display text-lg font-semibold text-kardashev-black">
                Exam updates could not be loaded right now.
              </p>
              <p className="mt-2 text-sm text-[#595959]">
                Please try again shortly.
              </p>
            </div>
          ) : cards.length === 0 ? (
            <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-10 text-center">
              <p className="font-display text-lg font-semibold text-kardashev-black">
                No examination updates match your current filter.
              </p>
              <p className="mt-2 text-sm text-[#595959]">
                Try clearing your search or selecting another notification
                category.
              </p>
              {(activeCategorySlug || activeQuery) && (
                <Link
                  href="/updates"
                  className="mt-6 inline-block border border-kardashev-black px-4 py-2 text-sm font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
                >
                  Reset filters
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex flex-col gap-4">
                {cards.map((update) => (
                  <UpdateCard key={update.slug} update={update} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Updates pagination"
                  className="flex items-center justify-between border-t border-kardashev-black/10 pt-6"
                >
                  <span className="text-xs text-[#595959]">
                    Page {currentPage} of {totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    {currentPage > 1 && (
                      <Link
                        href={buildPageUrl({
                          category: activeCategorySlug,
                          q: activeQuery,
                          sort: activeSort,
                          page: currentPage - 1,
                        })}
                        className="border border-kardashev-black/20 px-3 py-1.5 text-xs font-medium text-kardashev-black hover:bg-kardashev-offwhite"
                      >
                        Previous
                      </Link>
                    )}
                    {currentPage < totalPages && (
                      <Link
                        href={buildPageUrl({
                          category: activeCategorySlug,
                          q: activeQuery,
                          sort: activeSort,
                          page: currentPage + 1,
                        })}
                        className="border border-kardashev-black/20 px-3 py-1.5 text-xs font-medium text-kardashev-black hover:bg-kardashev-offwhite"
                      >
                        Next
                      </Link>
                    )}
                  </div>
                </nav>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
