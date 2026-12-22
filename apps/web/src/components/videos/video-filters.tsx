import Link from "next/link";
import { Search, X } from "lucide-react";
import type { ArticleCategoryDto } from "@/types/articles";
import { cn } from "@/lib/utils";

interface VideoFiltersProps {
  categories: ArticleCategoryDto[];
  activeCategorySlug?: string;
  activeQuery?: string;
}

function buildFilterUrl(params: { category?: string; q?: string }) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  const qs = sp.toString();
  return qs ? `/videos?${qs}` : "/videos";
}

export function VideoFilters({
  categories,
  activeCategorySlug,
  activeQuery,
}: VideoFiltersProps) {
  return (
    <div className="space-y-6">
      <form
        method="GET"
        action="/videos"
        className="flex w-full max-w-md items-center gap-2"
        role="search"
        aria-label="Search video lectures"
      >
        {activeCategorySlug && (
          <input type="hidden" name="category" value={activeCategorySlug} />
        )}
        <label htmlFor="video-search" className="sr-only">
          Search video lectures by title or keyword
        </label>
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
            aria-hidden="true"
          />
          <input
            id="video-search"
            name="q"
            type="search"
            defaultValue={activeQuery ?? ""}
            placeholder="Search lectures or topics..."
            className="h-10 w-full border border-kardashev-black/20 bg-kardashev-white pl-9 pr-3 text-sm text-kardashev-black placeholder:text-[#595959] focus:border-kardashev-black focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-10 shrink-0 bg-kardashev-black px-4 text-sm font-medium text-kardashev-white transition-colors hover:bg-kardashev-black/85"
        >
          Search
        </button>
        {activeQuery && (
          <Link
            href={buildFilterUrl({ category: activeCategorySlug })}
            className="inline-flex h-10 shrink-0 items-center gap-1 border border-kardashev-black/20 bg-kardashev-white px-3 text-xs font-medium text-kardashev-black hover:bg-kardashev-offwhite"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </Link>
        )}
      </form>

      <nav aria-label="Video categories" className="flex flex-wrap gap-2">
        <Link
          href={buildFilterUrl({ q: activeQuery })}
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
    </div>
  );
}
