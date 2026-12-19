import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/cards/article-card";
import { ArticleFilters } from "@/components/current-affairs/article-filters";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import {
  CURRENT_AFFAIRS_CATEGORIES,
  PLACEHOLDER_CURRENT_AFFAIRS,
} from "@/data/current-affairs-placeholders";

export const metadata: Metadata = {
  title: "Current Affairs",
  description:
    "Examination-oriented news analysis and important developments for UPSC and State PCS aspirants.",
};

const PAGE_SIZE = 6;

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

export default async function CurrentAffairsPage({
  searchParams,
}: CurrentAffairsPageProps) {
  const resolved = await searchParams;
  const activeCategory = CURRENT_AFFAIRS_CATEGORIES.find(
    (c) => c === resolved.category
  );
  const activeQuery = resolved.q?.trim() || undefined;
  const activeSort: "latest" | "older" =
    resolved.sort === "older" ? "older" : "latest";

  const filtered = PLACEHOLDER_CURRENT_AFFAIRS.filter((article) => {
    if (activeCategory && article.category !== activeCategory) return false;
    if (activeQuery) {
      const needle = activeQuery.toLowerCase();
      const haystack =
        `${article.title} ${article.excerpt} ${article.category}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  }).sort((a, b) =>
    activeSort === "latest"
      ? b.sortOrder - a.sortOrder
      : a.sortOrder - b.sortOrder
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const parsedPage = Number(resolved.page ?? "1");
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage >= 1
      ? Math.min(Math.floor(parsedPage), totalPages)
      : 1;

  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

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

        <p className="mt-6 border border-kardashev-black/15 bg-kardashev-white px-4 py-3 text-xs text-[#595959]">
          Illustrative sample dataset: Articles below are placeholder entries
          demonstrating layout, filtering, and study structure before backend
          content publishing is connected.
        </p>

        <div className="mt-8">
          <ArticleFilters
            activeCategory={activeCategory}
            activeQuery={activeQuery}
            activeSort={activeSort}
          />
        </div>

        {paginated.length === 0 ? (
          <div className="mt-12 border border-kardashev-black/15 bg-kardashev-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-kardashev-black">
              No articles have been published in this category yet.
            </p>
            <p className="mt-2 text-sm text-[#595959]">
              Try clearing your search or selecting another category.
            </p>
            <Link
              href="/current-affairs"
              className="mt-6 inline-block border border-kardashev-black px-4 py-2 text-sm font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
            >
              Reset filters
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {paginated.map((article) => (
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
                      category: activeCategory,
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
                      category: activeCategory,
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
