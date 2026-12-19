import Link from "next/link";
import { Search, X } from "lucide-react";
import {
  RESOURCE_SUBJECTS,
  RESOURCE_TYPES,
} from "@/data/resources-placeholders";
import { cn } from "@/lib/utils";

interface ResourceFiltersProps {
  activeSubject?: string;
  activeType?: string;
  activeQuery?: string;
}

function buildFilterUrl(params: {
  subject?: string;
  type?: string;
  q?: string;
}) {
  const sp = new URLSearchParams();
  if (params.subject) sp.set("subject", params.subject);
  if (params.type) sp.set("type", params.type);
  if (params.q) sp.set("q", params.q);
  const qs = sp.toString();
  return qs ? `/study-resources?${qs}` : "/study-resources";
}

export function ResourceFilters({
  activeSubject,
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
          {activeSubject && (
            <input type="hidden" name="subject" value={activeSubject} />
          )}
          {activeType && (
            <input type="hidden" name="type" value={activeType} />
          )}
          <label htmlFor="resource-search" className="sr-only">
            Search resources by title, topic, or keyword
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
              placeholder="Search by title, topic, or keyword..."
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
                subject: activeSubject,
                type: activeType,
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
            href={buildFilterUrl({ subject: activeSubject, q: activeQuery })}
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
          {RESOURCE_TYPES.map((type) => {
            const isActive = activeType === type;
            return (
              <Link
                key={type}
                href={buildFilterUrl({
                  subject: activeSubject,
                  type,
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
                {type}
              </Link>
            );
          })}
        </nav>
      </div>

      <nav aria-label="Subject filters" className="flex flex-wrap gap-2">
        <Link
          href={buildFilterUrl({ type: activeType, q: activeQuery })}
          aria-current={!activeSubject ? "true" : undefined}
          className={cn(
            "border px-3 py-1.5 text-xs font-medium transition-colors",
            !activeSubject
              ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
              : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40 hover:text-kardashev-black"
          )}
        >
          All Subjects
        </Link>
        {RESOURCE_SUBJECTS.map((subject) => {
          const isActive = activeSubject === subject;
          return (
            <Link
              key={subject}
              href={buildFilterUrl({
                subject,
                type: activeType,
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
              {subject}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
