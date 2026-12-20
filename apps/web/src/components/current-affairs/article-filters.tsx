import Link from "next/link";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ArticleCategoryDto } from "@/types/articles";

interface ArticleFiltersProps {
  categories: ArticleCategoryDto[];
  activeCategorySlug?: string;
  activeQuery?: string;
  activeSort: "latest" | "older";
}

function buildFilterUrl(params: {
  category?: string;
  q?: string;
  sort?: "latest" | "older";
  page?: number;
}) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.sort && params.sort !== "latest") sp.set("sort", params.sort);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/current-affairs?${qs}` : "/current-affairs";
}

export function ArticleFilters({
  categories,
  activeCategorySlug,
  activeQuery,
  activeSort,
}: ArticleFiltersProps) {
  return (
    <div className="space-y-6 border-b border-kardashev-black/10 pb-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <form
          method="GET"
          action="/current-affairs"
          className="flex w-full max-w-md items-center gap-2"
          role="search"
          aria-label="Search current affairs articles"
        >
          {activeCategorySlug && (
            <input type="hidden" name="category" value={activeCategorySlug} />
          )}
          {activeSort !== "latest" && (
            <input type="hidden" name="sort" value={activeSort} />
          )}
          <label htmlFor="ca-search" className="sr-only">
            Search articles by title or keyword
          </label>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
              aria-hidden="true"
            />
            <input
              id="ca-search"
              name="q"
              type="search"
              defaultValue={activeQuery ?? ""}
              placeholder="Search by title or keyword..."
              className="h-10 w-full border border-kardashev-black/20 bg-kardashev-white pl-9 pr-3 text-sm text-kardashev-black placeholder:text-[#595959] focus:border-kardashev-black focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-10 bg-kardashev-black px-4 text-sm font-medium text-kardashev-white transition-colors hover:bg-kardashev-black/85"
          >
            Search
          </button>
          {activeQuery && (
            <Link
              href={buildFilterUrl({
                category: activeCategorySlug,
                sort: activeSort,
              })}
              className="inline-flex h-10 items-center gap-1 border border-kardashev-black/20 bg-kardashev-white px-3 text-xs font-medium text-kardashev-black hover:bg-kardashev-offwhite"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </Link>
          )}
        </form>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-xs uppercase tracking-wider text-[#595959]">
            Sort:
          </span>
          <Link
            href={buildFilterUrl({
              category: activeCategorySlug,
              q: activeQuery,
              sort: "latest",
            })}
            aria-current={activeSort === "latest" ? "true" : undefined}
            className={cn(
              "border px-3 py-1.5 text-xs font-medium transition-colors",
              activeSort === "latest"
                ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
                : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40 hover:text-kardashev-black"
            )}
          >
            Latest
          </Link>
          <Link
            href={buildFilterUrl({
              category: activeCategorySlug,
              q: activeQuery,
              sort: "older",
            })}
            aria-current={activeSort === "older" ? "true" : undefined}
            className={cn(
              "border px-3 py-1.5 text-xs font-medium transition-colors",
              activeSort === "older"
                ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
                : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40 hover:text-kardashev-black"
            )}
          >
            Older
          </Link>
        </div>
      </div>

      {categories.length > 0 && (
        <nav aria-label="Category filters" className="flex flex-wrap gap-2">
          <Link
            href={buildFilterUrl({ q: activeQuery, sort: activeSort })}
            aria-current={!activeCategorySlug ? "true" : undefined}
            className={cn(
              "border px-3 py-1.5 text-xs font-medium transition-colors",
              !activeCategorySlug
                ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
                : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40 hover:text-kardashev-black"
            )}
          >
            All Categories
          </Link>
          {categories.map((category) => {
            const isActive = activeCategorySlug === category.slug;
            return (
              <Link
                key={category.id}
                href={buildFilterUrl({
                  category: category.slug,
                  q: activeQuery,
                  sort: activeSort,
                })}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "border px-3 py-1.5 text-xs font-medium transition-colors",
                  isActive
                    ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
                    : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40 hover:text-kardashev-black"
                )}
              >
                {category.name}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
