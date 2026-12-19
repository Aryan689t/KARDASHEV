import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PracticeQuizRunner } from "@/components/practice/practice-quiz-runner";
import {
  getPracticeSetBySlug,
  PLACEHOLDER_PRACTICE_SETS,
} from "@/data/practice-placeholders";

interface PracticeDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return PLACEHOLDER_PRACTICE_SETS.map((item) => ({
    slug: item.slug,
  }));
}

export async function generateMetadata({
  params,
}: PracticeDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const practiceSet = getPracticeSetBySlug(slug);
  if (!practiceSet) {
    return { title: "Practice Set Not Found" };
  }
  return {
    title: practiceSet.title,
    description: practiceSet.description,
  };
}

export default async function PracticeDetailPage({
  params,
}: PracticeDetailPageProps) {
  const { slug } = await params;
  const practiceSet = getPracticeSetBySlug(slug);

  if (!practiceSet) {
    notFound();
  }

  return (
    <section className="bg-kardashev-offwhite">
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Practice", href: "/practice" },
            {
              label: practiceSet.subject,
              href: `/practice?subject=${encodeURIComponent(practiceSet.subject)}`,
            },
            { label: practiceSet.title },
          ]}
        />

        <header className="mt-8 space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#595959]">
            <span className="bg-kardashev-black px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-white">
              {practiceSet.subject}
            </span>
            <span className="border border-kardashev-black/15 bg-kardashev-white px-2.5 py-1 font-medium text-kardashev-black">
              {practiceSet.difficulty}
            </span>
            <span>{practiceSet.topic}</span>
            <span>• {practiceSet.questions.length} Questions</span>
          </div>

          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-kardashev-black sm:text-4xl">
            {practiceSet.title}
          </h1>

          <p className="text-base leading-relaxed text-[#595959]">
            {practiceSet.description}
          </p>

          <p className="border border-kardashev-black/15 bg-kardashev-white px-4 py-3 text-xs text-[#595959]">
            Illustrative sample quiz: Questions and explanations are sample
            items for practice interface testing, not official UPSC previous-year
            questions. Results remain local to this browser session.
          </p>
        </header>

        <div className="mt-10">
          <PracticeQuizRunner questions={practiceSet.questions} />
        </div>
      </div>
    </section>
  );
}
