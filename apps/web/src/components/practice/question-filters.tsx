import Link from "next/link";
import { Search, X } from "lucide-react";
import type { ArticleCategoryDto } from "@/types/articles";
import type { QuestionDifficulty } from "@/types/questions";
import { cn } from "@/lib/utils";

interface QuestionFiltersProps {
  categories: ArticleCategoryDto[];
  activeCategorySlug?: string;
  activeDifficulty?: QuestionDifficulty;
  activeQuery?: string;
}

const DIFFICULTIES: Array<{ value: QuestionDifficulty; label: string }> = [
  { value: "foundation", label: "Foundation" },
  { value: "moderate", label: "Moderate" },
  { value: "advanced", label: "Advanced" },
];

function buildFilterUrl(params: {
  category?: string;
  difficulty?: QuestionDifficulty;
  q?: string;
}) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.difficulty) sp.set("difficulty", params.difficulty);
  if (params.q) sp.set("q", params.q);
  const qs = sp.toString();
  return qs ? `/practice/questions?${qs}` : "/practice/questions";
}

export function QuestionFilters({
  categories,
  activeCategorySlug,
  activeDifficulty,
  activeQuery,
}: QuestionFiltersProps) {
  return (
    <div className="space-y-6 border-b border-kardashev-black/10 pb-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <form
          method="GET"
          action="/practice/questions"
          className="flex w-full max-w-md items-center gap-2"
          role="search"
          aria-label="Search practice questions"
        >
          {activeCategorySlug && (
            <input type="hidden" name="category" value={activeCategorySlug} />
          )}
          {activeDifficulty && (
            <input type="hidden" name="difficulty" value={activeDifficulty} />
          )}
          <label htmlFor="question-search" className="sr-only">
            Search questions by prompt or topic
          </label>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
              aria-hidden="true"
            />
            <input
              id="question-search"
              name="q"
              type="search"
              defaultValue={activeQuery ?? ""}
              placeholder="Search questions or topics..."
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
                difficulty: activeDifficulty,
              })}
              className="inline-flex h-10 items-center gap-1 border border-kardashev-black/20 bg-kardashev-white px-3 text-xs font-medium text-kardashev-black hover:bg-kardashev-offwhite"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </Link>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs uppercase tracking-wider text-[#595959]">
            Difficulty:
          </span>
          <Link
            href={buildFilterUrl({
              category: activeCategorySlug,
              q: activeQuery,
            })}
            aria-current={!activeDifficulty ? "true" : undefined}
            className={cn(
              "border px-3 py-1.5 text-xs font-medium transition-colors",
              !activeDifficulty
                ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
                : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40 hover:text-kardashev-black"
            )}
          >
            All
          </Link>
          {DIFFICULTIES.map((diff) => {
            const isActive = activeDifficulty === diff.value;
            return (
              <Link
                key={diff.value}
                href={buildFilterUrl({
                  category: activeCategorySlug,
                  difficulty: diff.value,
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
                {diff.label}
              </Link>
            );
          })}
        </div>
      </div>

      <nav aria-label="Question categories" className="flex flex-wrap gap-2">
        <Link
          href={buildFilterUrl({
            difficulty: activeDifficulty,
            q: activeQuery,
          })}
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
                difficulty: activeDifficulty,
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
