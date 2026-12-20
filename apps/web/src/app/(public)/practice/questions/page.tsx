import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { QuestionFilters } from "@/components/practice/question-filters";
import { buttonVariants } from "@/components/ui/button";
import {
  listPublicQuestionCategories,
  listPublishedQuestions,
} from "@/services/questions.service";
import type { ArticleCategoryDto } from "@/types/articles";
import type { PublicQuestionDto, QuestionDifficulty } from "@/types/questions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Practice Questions",
  description:
    "UPSC-style multiple-choice practice questions organized by subject and difficulty with server-verified explanations.",
};

interface PracticeQuestionsPageProps {
  searchParams: Promise<{
    category?: string;
    difficulty?: string;
    q?: string;
    page?: string;
  }>;
}

const PAGE_SIZE = 10;

function isValidDifficulty(val?: string): val is QuestionDifficulty {
  return val === "foundation" || val === "moderate" || val === "advanced";
}

function buildPageUrl(params: {
  category?: string;
  difficulty?: QuestionDifficulty;
  q?: string;
  page: number;
}) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.difficulty) sp.set("difficulty", params.difficulty);
  if (params.q) sp.set("q", params.q);
  if (params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/practice/questions?${qs}` : "/practice/questions";
}

export default async function PracticeQuestionsPage({
  searchParams,
}: PracticeQuestionsPageProps) {
  const resolved = await searchParams;
  const activeCategorySlug = resolved.category?.trim() || undefined;
  const activeDifficulty = isValidDifficulty(resolved.difficulty)
    ? resolved.difficulty
    : undefined;
  const activeQuery = resolved.q?.trim() || undefined;
  const parsedPage = Number(resolved.page ?? "1");
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage >= 1
      ? Math.floor(parsedPage)
      : 1;

  let categories: ArticleCategoryDto[] = [];
  let questions: PublicQuestionDto[] = [];
  let totalPages = 1;
  let backendUnavailable = false;

  try {
    const [catRes, questionsRes] = await Promise.all([
      listPublicQuestionCategories(),
      listPublishedQuestions({
        page: currentPage,
        limit: PAGE_SIZE,
        category: activeCategorySlug,
        difficulty: activeDifficulty,
        q: activeQuery,
      }),
    ]);

    categories = catRes;
    questions = questionsRes.items;
    totalPages = questionsRes.pagination.totalPages;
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
            { label: "Questions" },
          ]}
        />

        <div className="mt-8 max-w-3xl">
          <p className="font-serif text-lg italic text-[#595959]">
            Question Bank
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
            MCQ Practice Questions
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#595959] sm:text-lg">
            Practice individual UPSC-style multiple-choice questions by subject
            and difficulty. Explanations are revealed after you submit an answer.
          </p>
        </div>

        <div className="mt-8">
          <QuestionFilters
            categories={categories}
            activeCategorySlug={activeCategorySlug}
            activeDifficulty={activeDifficulty}
            activeQuery={activeQuery}
          />
        </div>

        {backendUnavailable ? (
          <div className="mt-10 border border-kardashev-black/15 bg-kardashev-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-kardashev-black">
              Practice questions could not be loaded right now.
            </p>
            <p className="mt-2 text-sm text-[#595959]">
              Please try again shortly.
            </p>
          </div>
        ) : questions.length === 0 ? (
          <div className="mt-10 border border-kardashev-black/15 bg-kardashev-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-kardashev-black">
              No published questions match your current filter.
            </p>
            {(activeCategorySlug || activeDifficulty || activeQuery) && (
              <Link
                href="/practice/questions"
                className="mt-4 inline-block text-sm font-medium text-kardashev-blue hover:underline"
              >
                Reset filters and view all questions
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-10 space-y-8">
            <div className="space-y-4">
              {questions.map((question) => (
                <article
                  key={question.id}
                  className="flex flex-col justify-between gap-4 border border-kardashev-black/10 bg-kardashev-white p-6 transition-colors hover:border-kardashev-black/30 sm:flex-row sm:items-center"
                >
                  <div className="max-w-3xl space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {question.categories.map(({ category }) => (
                        <span
                          key={category.id}
                          className="bg-kardashev-black px-2 py-0.5 font-medium text-kardashev-white"
                        >
                          {category.name}
                        </span>
                      ))}
                      <span className="border border-kardashev-black/20 px-2 py-0.5 font-medium capitalize text-kardashev-black">
                        {question.difficulty}
                      </span>
                      {question.topic && (
                        <span className="text-[#595959]">{question.topic}</span>
                      )}
                    </div>

                    <h2 className="font-display text-lg font-semibold leading-snug text-kardashev-black">
                      <Link
                        href={`/practice/questions/${question.slug}`}
                        className="hover:underline"
                      >
                        {question.questionText}
                      </Link>
                    </h2>
                  </div>

                  <Link
                    href={`/practice/questions/${question.slug}`}
                    className={buttonVariants({ size: "sm", className: "shrink-0" })}
                  >
                    <span>Practice</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Questions pagination"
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
                        difficulty: activeDifficulty,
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
                        difficulty: activeDifficulty,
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
