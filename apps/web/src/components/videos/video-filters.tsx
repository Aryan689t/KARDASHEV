import Link from "next/link";
import { Search, X } from "lucide-react";
import { VIDEO_CATEGORIES } from "@/data/videos-placeholders";
import { cn } from "@/lib/utils";

interface VideoFiltersProps {
  activeCategory?: string;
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
  activeCategory,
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
        {activeCategory && (
          <input type="hidden" name="category" value={activeCategory} />
        )}
        <label htmlFor="video-search" className="sr-only">
          Search video lectures by title or keyword
        </label>
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
            aria-hidden="true"
          />
          <input
            id="video-search"
            name="q"
            type="search"
            defaultValue={activeQuery ?? ""}
            placeholder="Search lectures by title or keyword..."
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
            href={buildFilterUrl({ category: activeCategory })}
            className="inline-flex h-10 items-center gap-1 border border-kardashev-black/20 bg-kardashev-white px-3 text-xs font-medium text-kardashev-black hover:bg-kardashev-offwhite"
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
          aria-current={!activeCategory ? "true" : undefined}
          className={cn(
            "border px-3 py-1.5 text-xs font-medium transition-colors",
            !activeCategory
              ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
              : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40 hover:text-kardashev-black"
          )}
        >
          All Categories
        </Link>
        {VIDEO_CATEGORIES.map((category) => {
          const isActive = activeCategory === category;
          return (
            <Link
              key={category}
              href={buildFilterUrl({ category, q: activeQuery })}
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "border px-3 py-1.5 text-xs font-medium transition-colors",
                isActive
                  ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
                  : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40 hover:text-kardashev-black"
              )}
            >
              {category}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
