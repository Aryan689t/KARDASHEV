import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckSquare, Clock } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { MockTestFilters } from "@/components/practice/mock-test-filters";
import { buttonVariants } from "@/components/ui/button";
import {
  listPublicQuizCategories,
  listPublishedQuizzes,
} from "@/services/quizzes.service";
import type { ArticleCategoryDto } from "@/types/articles";
import type { PublishedQuizSummaryDto } from "@/types/quizzes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Timed Mock Tests",
  description:
    "Full-length timed UPSC Prelims and State PCS mock tests with server-authoritative scoring and detailed explanations.",
};

interface PracticeTestsPageProps {
  searchParams: Promise<{
    category?: string;
    q?: string;
    page?: string;
  }>;
}

const PAGE_SIZE = 10;

function buildPageUrl(params: {
  category?: string;
  q?: string;
  page: number;
}) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/practice/tests?${qs}` : "/practice/tests";
}

export default async function PracticeTestsPage({
  searchParams,
}: PracticeTestsPageProps) {
  const resolved = await searchParams;
  const activeCategorySlug = resolved.category?.trim() || undefined;
  const activeQuery = resolved.q?.trim() || undefined;
  const parsedPage = Number(resolved.page ?? "1");
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage >= 1
      ? Math.floor(parsedPage)
      : 1;

  let categories: ArticleCategoryDto[] = [];
  let quizzes: PublishedQuizSummaryDto[] = [];
  let totalPages = 1;
  let backendUnavailable = false;

  try {
    const [catRes, quizzesRes] = await Promise.all([
      listPublicQuizCategories(),
      listPublishedQuizzes({
        page: currentPage,
        limit: PAGE_SIZE,
        category: activeCategorySlug,
        q: activeQuery,
      }),
    ]);

    categories = catRes;
    quizzes = quizzesRes.items;
    totalPages = quizzesRes.pagination.totalPages;
  } catch {
    backendUnavailable = true;
  }

  return (
    <section className="bg-kardashev-offwhite">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Practice", href: "/practice" },
            { label: "Mock Tests" },
          ]}
        />

        <div className="mt-8 max-w-3xl">
          <p className="font-serif text-lg italic text-[#595959]">
            Full-Length &amp; Sectional Assessment
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
            Timed Mock Tests
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#595959] sm:text-lg">
            Attempt timed UPSC and State PCS mock tests with autosaving,
            negative marking, and post-submission answer review — no student
            account required.
          </p>
        </div>

        <div className="mt-8">
          <MockTestFilters
            categories={categories}
            activeCategorySlug={activeCategorySlug}
            activeQuery={activeQuery}
          />
        </div>

        {backendUnavailable ? (
          <div className="mt-10 border border-kardashev-black/15 bg-kardashev-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-kardashev-black">
              Mock tests could not be loaded right now.
            </p>
            <p className="mt-2 text-sm text-[#595959]">
              Please try again shortly.
            </p>
          </div>
        ) : quizzes.length === 0 ? (
          <div className="mt-10 border border-kardashev-black/15 bg-kardashev-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-kardashev-black">
              No published mock tests match your current filter.
            </p>
            {(activeCategorySlug || activeQuery) && (
              <Link
                href="/practice/tests"
                className="mt-4 inline-block text-sm font-medium text-kardashev-blue hover:underline"
              >
                Reset filters and view all mock tests
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-10 space-y-8">
            <div className="grid gap-6 sm:grid-cols-2">
              {quizzes.map((quiz) => (
                <article
                  key={quiz.id}
                  className="flex flex-col justify-between border border-kardashev-black/10 bg-kardashev-white p-6 transition-colors hover:border-kardashev-black/30"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {quiz.categories.map(({ category }) => (
                        <span
                          key={category.id}
                          className="bg-kardashev-black px-2.5 py-0.5 font-medium uppercase tracking-wider text-kardashev-white"
                        >
                          {category.name}
                        </span>
                      ))}
                    </div>

                    <h2 className="mt-4 font-display text-xl font-semibold leading-snug tracking-tight text-kardashev-black">
                      <Link
                        href={`/practice/tests/${quiz.slug}`}
                        className="hover:underline"
                      >
                        {quiz.title}
                      </Link>
                    </h2>

                    {quiz.description && (
                      <p className="mt-2.5 text-sm leading-relaxed text-[#595959]">
                        {quiz.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-kardashev-black/10 pt-4">
                    <div className="flex items-center gap-4 text-xs font-medium text-[#595959]">
                      <span className="inline-flex items-center gap-1">
                        <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        {quiz.questionCount} Questions
                      </span>
                      {quiz.durationMinutes && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {quiz.durationMinutes} min
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/practice/tests/${quiz.slug}`}
                      className={buttonVariants({ size: "sm" })}
                    >
                      <span>Open Test</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Mock tests pagination"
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
                        page: currentPage - 1,
                      })}
                      className="border border-kardashev-black/20 bg-kardashev-white px-3 py-1.5 text-xs font-medium text-kardashev-black hover:bg-kardashev-offwhite"
                    >
                      Previous
                    </Link>
                  )}
                  {currentPage < totalPages && (
                    <Link
                      href={buildPageUrl({
                        category: activeCategorySlug,
                        q: activeQuery,
                        page: currentPage + 1,
                      })}
                      className="border border-kardashev-black/20 bg-kardashev-white px-3 py-1.5 text-xs font-medium text-kardashev-black hover:bg-kardashev-offwhite"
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
  );
}
