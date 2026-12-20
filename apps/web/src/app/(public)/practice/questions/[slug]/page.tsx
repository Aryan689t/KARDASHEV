import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { QuestionPracticeRunner } from "@/components/practice/question-practice-runner";
import { getPublishedQuestionBySlug } from "@/services/questions.service";

export const dynamic = "force-dynamic";

interface PracticeQuestionDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PracticeQuestionDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const question = await getPublishedQuestionBySlug(slug);
    if (!question) {
      return { title: "Question Not Found" };
    }
    return {
      title: question.topic
        ? `${question.topic} — Practice Question`
        : "Practice Question",
      description: question.questionText.slice(0, 160),
    };
  } catch {
    return { title: "Practice Questions" };
  }
}

export default async function PracticeQuestionDetailPage({
  params,
}: PracticeQuestionDetailPageProps) {
  const { slug } = await params;

  let question = null;
  try {
    question = await getPublishedQuestionBySlug(slug);
  } catch {
    question = null;
  }

  if (!question) {
    notFound();
  }

  const primaryCategory = question.categories[0]?.category;

  return (
    <section className="bg-kardashev-offwhite">
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Practice", href: "/practice" },
            { label: "Questions", href: "/practice/questions" },
            ...(primaryCategory
              ? [
                  {
                    label: primaryCategory.name,
                    href: `/practice/questions?category=${encodeURIComponent(primaryCategory.slug)}`,
                  },
                ]
              : []),
            { label: question.topic ?? "MCQ" },
          ]}
        />

        <header className="mt-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#595959]">
            {question.categories.map(({ category }) => (
              <Link
                key={category.id}
                href={`/practice/questions?category=${encodeURIComponent(category.slug)}`}
                className="bg-kardashev-black px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-white"
              >
                {category.name}
              </Link>
            ))}
            <span className="border border-kardashev-black/15 bg-kardashev-white px-2.5 py-1 font-medium capitalize text-kardashev-black">
              {question.difficulty}
            </span>
            {question.topic && <span>• {question.topic}</span>}
          </div>

          <h1 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black sm:text-3xl">
            Practice Question
          </h1>
        </header>

        <div className="mt-8">
          <QuestionPracticeRunner question={question} />
        </div>

        <div className="mt-8">
          <Link
            href="/practice/questions"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-kardashev-black hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Question Bank</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
