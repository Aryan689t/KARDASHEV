import type { Metadata } from "next";
import Link from "next/link";
import { UpdateCard } from "@/components/cards/update-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { UpdateFilters } from "@/components/updates/update-filters";
import {
  PLACEHOLDER_UPDATES_LIST,
  UPDATE_CATEGORIES,
} from "@/data/updates-placeholders";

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
  }>;
}

export default async function UpdatesPage({ searchParams }: UpdatesPageProps) {
  const resolved = await searchParams;
  const activeCategory = UPDATE_CATEGORIES.find(
    (item) => item === resolved.category
  );
  const activeQuery = resolved.q?.trim() || undefined;
  const activeSort: "latest" | "older" =
    resolved.sort === "older" ? "older" : "latest";

  const filtered = PLACEHOLDER_UPDATES_LIST.filter((update) => {
    if (activeCategory && update.category !== activeCategory) return false;
    if (activeQuery) {
      const needle = activeQuery.toLowerCase();
      const haystack =
        `${update.title} ${update.organization} ${update.category} ${update.summary}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  }).sort((a, b) =>
    activeSort === "latest"
      ? b.sortOrder - a.sortOrder
      : a.sortOrder - b.sortOrder
  );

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

          <p className="mt-6 border border-kardashev-black/15 bg-kardashev-white px-4 py-3 text-xs text-[#595959]">
            Illustrative sample dataset: Entries below are placeholder records
            with no fabricated dates, deadlines, eligibility rules, or official
            notification URLs.
          </p>

          <div className="mt-8">
            <UpdateFilters
              activeCategory={activeCategory}
              activeQuery={activeQuery}
              activeSort={activeSort}
            />
          </div>
        </div>
      </section>

      <section className="bg-kardashev-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
          {filtered.length === 0 ? (
            <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-10 text-center">
              <p className="font-display text-lg font-semibold text-kardashev-black">
                No examination updates match your current filter.
              </p>
              <p className="mt-2 text-sm text-[#595959]">
                Try clearing your search or selecting another notification
                category.
              </p>
              <Link
                href="/updates"
                className="mt-6 inline-block border border-kardashev-black px-4 py-2 text-sm font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
              >
                Reset filters
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filtered.map((update) => (
                <UpdateCard key={update.slug} update={update} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
