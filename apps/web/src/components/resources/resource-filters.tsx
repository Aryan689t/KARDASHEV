import Link from "next/link";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ArticleCategoryDto } from "@/types/articles";
import type { ResourceFileType } from "@/types/resources";

interface ResourceFiltersProps {
  categories: ArticleCategoryDto[];
  activeCategorySlug?: string;
  activeType?: ResourceFileType;
  activeQuery?: string;
}

const RESOURCE_TYPE_OPTIONS: { label: string; value: ResourceFileType }[] = [
  { label: "External Link", value: "text/uri-list" },
  { label: "PDF URL", value: "application/pdf" },
];

function buildFilterUrl(params: {
  category?: string;
  fileType?: ResourceFileType;
  q?: string;
}) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.fileType) sp.set("fileType", params.fileType);
  if (params.q) sp.set("q", params.q);
  const qs = sp.toString();
  return qs ? `/study-resources?${qs}` : "/study-resources";
}

export function ResourceFilters({
  categories,
  activeCategorySlug,
  activeType,
  activeQuery,
}: ResourceFiltersProps) {
  return (
    <div className="space-y-6 border-b border-kardashev-black/10 pb-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <form
          method="GET"
          action="/study-resources"
          className="flex w-full max-w-md items-center gap-2"
          role="search"
          aria-label="Search study resources"
        >
          {activeCategorySlug && (
            <input type="hidden" name="category" value={activeCategorySlug} />
          )}
          {activeType && (
            <input type="hidden" name="fileType" value={activeType} />
          )}
          <label htmlFor="resource-search" className="sr-only">
            Search resources by title or keyword
          </label>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
              aria-hidden="true"
            />
            <input
              id="resource-search"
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
                fileType: activeType,
              })}
              className="inline-flex h-10 items-center gap-1 border border-kardashev-black/20 bg-kardashev-white px-3 text-xs font-medium text-kardashev-black hover:bg-kardashev-offwhite"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </Link>
          )}
        </form>

        <nav
          aria-label="Resource types"
          className="flex flex-wrap items-center gap-2"
        >
          <span className="text-xs uppercase tracking-wider text-[#595959]">
            Type:
          </span>
          <Link
            href={buildFilterUrl({
              category: activeCategorySlug,
              q: activeQuery,
            })}
            aria-current={!activeType ? "true" : undefined}
            className={cn(
              "border px-3 py-1.5 text-xs font-medium transition-colors",
              !activeType
                ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
                : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40 hover:text-kardashev-black"
            )}
          >
            All
          </Link>
          {RESOURCE_TYPE_OPTIONS.map((typeOption) => {
            const isActive = activeType === typeOption.value;
            return (
              <Link
                key={typeOption.value}
                href={buildFilterUrl({
                  category: activeCategorySlug,
                  fileType: typeOption.value,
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
                {typeOption.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {categories.length > 0 && (
        <nav aria-label="Category filters" className="flex flex-wrap gap-2">
          <Link
            href={buildFilterUrl({ fileType: activeType, q: activeQuery })}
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
                  fileType: activeType,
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
      )}
    </div>
  );
}
