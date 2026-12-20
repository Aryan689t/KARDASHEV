import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/cards/article-card";
import { ArticleFilters } from "@/components/current-affairs/article-filters";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import {
  listPublicArticleCategories,
  listPublishedArticles,
} from "@/services/articles.service";
import type { ArticleCategoryDto } from "@/types/articles";
import type { ArticlePreview } from "@/types/content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Current Affairs",
  description:
    "Examination-oriented news analysis and important developments for UPSC and State PCS aspirants.",
};

const PAGE_SIZE = 9;

interface CurrentAffairsPageProps {
  searchParams: Promise<{
    category?: string;
    q?: string;
    sort?: string;
    page?: string;
  }>;
}

function buildPageUrl(params: {
  category?: string;
  q?: string;
  sort: "latest" | "older";
  page: number;
}) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.sort !== "latest") sp.set("sort", params.sort);
  if (params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/current-affairs?${qs}` : "/current-affairs";
}

function formatPublishedDate(dateStr: string | null): string {
  if (!dateStr) return "Published";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function CurrentAffairsPage({
  searchParams,
}: CurrentAffairsPageProps) {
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
  let cards: ArticlePreview[] = [];
  let totalPages = 1;
  let backendUnavailable = false;

  try {
    const [catRes, articleRes] = await Promise.all([
      listPublicArticleCategories(),
      listPublishedArticles({
        page: currentPage,
        limit: PAGE_SIZE,
        category: activeCategorySlug,
        q: activeQuery,
        sort: activeSort,
      }),
    ]);

    categories = catRes;
    totalPages = articleRes.pagination.totalPages;
    cards = articleRes.items.map((item) => ({
      slug: item.slug,
      title: item.title,
      category: item.categories[0]?.category.name ?? "Current Affairs",
      publishedAt: formatPublishedDate(item.publishedAt),
      excerpt: item.excerpt ?? "",
    }));
  } catch {
    backendUnavailable = true;
  }

  return (
    <section className="bg-kardashev-offwhite">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Current Affairs" },
          ]}
        />

        <div className="mt-8 max-w-3xl">
          <p className="font-serif text-lg italic text-[#595959]">
            UPSC &amp; State PCS Analysis
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
            Current Affairs
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#595959] sm:text-lg">
            Examination-oriented news analysis and important developments for
            UPSC and State PCS aspirants.
          </p>
        </div>

        <div className="mt-8">
          <ArticleFilters
            categories={categories}
            activeCategorySlug={activeCategorySlug}
            activeQuery={activeQuery}
            activeSort={activeSort}
          />
        </div>

        {backendUnavailable ? (
          <div className="mt-12 border border-kardashev-black/15 bg-kardashev-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-kardashev-black">
              Unable to load Current Affairs right now.
            </p>
            <p className="mt-2 text-sm text-[#595959]">
              Please ensure the backend API service is running and try again.
            </p>
          </div>
        ) : cards.length === 0 ? (
          <div className="mt-12 border border-kardashev-black/15 bg-kardashev-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-kardashev-black">
              No articles have been published in this category yet.
            </p>
            <p className="mt-2 text-sm text-[#595959]">
              Try clearing your search or selecting another category.
            </p>
            {(activeCategorySlug || activeQuery) && (
              <Link
                href="/current-affairs"
                className="mt-6 inline-block border border-kardashev-black px-4 py-2 text-sm font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
              >
                Reset filters
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((article) => (
                <ArticleCard key={article.slug} article={article} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-12 flex items-center justify-between border-t border-kardashev-black/10 pt-6 text-sm"
              >
                {currentPage > 1 ? (
                  <Link
                    href={buildPageUrl({
                      category: activeCategorySlug,
                      q: activeQuery,
                      sort: activeSort,
                      page: currentPage - 1,
                    })}
                    className="border border-kardashev-black/20 bg-kardashev-white px-4 py-2 font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
                  >
                    Previous
                  </Link>
                ) : (
                  <span className="border border-kardashev-black/10 px-4 py-2 text-[#595959]">
                    Previous
                  </span>
                )}

                <span className="text-xs text-[#595959]">
                  Page {currentPage} of {totalPages}
                </span>

                {currentPage < totalPages ? (
                  <Link
                    href={buildPageUrl({
                      category: activeCategorySlug,
                      q: activeQuery,
                      sort: activeSort,
                      page: currentPage + 1,
                    })}
                    className="border border-kardashev-black/20 bg-kardashev-white px-4 py-2 font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
                  >
                    Next
                  </Link>
                ) : (
                  <span className="border border-kardashev-black/10 px-4 py-2 text-[#595959]">
                    Next
                  </span>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}
