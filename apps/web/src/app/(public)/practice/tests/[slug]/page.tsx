import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { MockTestRunner } from "@/components/practice/mock-test-runner";
import { getPublishedQuizBySlug } from "@/services/quizzes.service";

export const dynamic = "force-dynamic";

interface MockTestDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: MockTestDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const quiz = await getPublishedQuizBySlug(slug);
    if (!quiz) {
      return { title: "Mock Test Not Found" };
    }
    return {
      title: quiz.title,
      description: quiz.description ?? undefined,
    };
  } catch {
    return { title: "Timed Mock Tests" };
  }
}

export default async function MockTestDetailPage({
  params,
}: MockTestDetailPageProps) {
  const { slug } = await params;

  let quiz = null;
  try {
    quiz = await getPublishedQuizBySlug(slug);
  } catch {
    quiz = null;
  }

  if (!quiz) {
    notFound();
  }

  const primaryCategory = quiz.categories[0]?.category;

  return (
    <section className="bg-kardashev-offwhite">
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 md:py-20">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Practice", href: "/practice" },
            { label: "Mock Tests", href: "/practice/tests" },
            ...(primaryCategory
              ? [
                  {
                    label: primaryCategory.name,
                    href: `/practice/tests?category=${encodeURIComponent(primaryCategory.slug)}`,
                  },
                ]
              : []),
            { label: quiz.title },
          ]}
        />

        <header className="mt-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#595959]">
            {quiz.categories.map(({ category }) => (
              <Link
                key={category.id}
                href={`/practice/tests?category=${encodeURIComponent(category.slug)}`}
                className="bg-kardashev-black px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-white"
              >
                {category.name}
              </Link>
            ))}
            {quiz.durationMinutes && (
              <span className="border border-kardashev-black/15 bg-kardashev-white px-2.5 py-1 font-medium text-kardashev-black">
                {quiz.durationMinutes} Minutes
              </span>
            )}
            <span>• {quiz.questionCount} Questions</span>
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-kardashev-black sm:text-4xl">
            {quiz.title}
          </h1>

          {quiz.description && (
            <p className="text-base leading-relaxed text-[#595959]">
              {quiz.description}
            </p>
          )}
        </header>

        <div className="mt-8">
          <MockTestRunner quiz={quiz} />
        </div>

        <div className="mt-8">
          <Link
            href="/practice/tests"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-kardashev-black hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Mock Tests</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
