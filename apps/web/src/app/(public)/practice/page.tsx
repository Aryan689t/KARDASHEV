import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckSquare } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PracticeFilters } from "@/components/practice/practice-filters";
import { buttonVariants } from "@/components/ui/button";
import {
  PLACEHOLDER_PRACTICE_SETS,
  PRACTICE_SUBJECTS,
} from "@/data/practice-placeholders";

export const metadata: Metadata = {
  title: "Practice & MCQs",
  description:
    "Interactive UPSC Prelims and State PCS multiple-choice practice sets with instant explanations and local score summaries.",
};

interface PracticePageProps {
  searchParams: Promise<{
    subject?: string;
  }>;
}

export default async function PracticePage({
  searchParams,
}: PracticePageProps) {
  const resolved = await searchParams;
  const activeSubject = PRACTICE_SUBJECTS.find(
    (item) => item === resolved.subject
  );

  const filtered = activeSubject
    ? PLACEHOLDER_PRACTICE_SETS.filter((set) => set.subject === activeSubject)
    : PLACEHOLDER_PRACTICE_SETS;

  return (
    <section className="bg-kardashev-offwhite">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Practice" }]}
        />

        <div className="mt-8 max-w-3xl">
          <p className="font-serif text-lg italic text-[#595959]">
            Self-Assessment
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
            Practice &amp; MCQs
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#595959] sm:text-lg">
            Subject-wise multiple-choice practice sets for UPSC Prelims and
            State PCS preparation. No student account required — attempts run
            locally in your browser session.
          </p>
        </div>

        <p className="mt-6 border border-kardashev-black/15 bg-kardashev-white px-4 py-3 text-xs text-[#595959]">
          Illustrative sample questions: These practice sets are sample MCQs
          for interface demonstration and are not actual UPSC previous-year
          examination papers.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Link
            href="/practice/questions"
            className={buttonVariants({ size: "sm" })}
          >
            <span>Browse Question Bank</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/practice/tests"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <span>Timed Mock Tests</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8">
          <PracticeFilters activeSubject={activeSubject} />
        </div>

        {filtered.length === 0 ? (
          <div className="mt-12 border border-kardashev-black/15 bg-kardashev-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-kardashev-black">
              No practice sets are available in this subject yet.
            </p>
            <p className="mt-2 text-sm text-[#595959]">
              Try selecting another subject or viewing all available practice
              sets.
            </p>
            <Link
              href="/practice"
              className="mt-6 inline-block border border-kardashev-black px-4 py-2 text-sm font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
            >
              View all practice sets
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {filtered.map((practiceSet) => (
              <article
                key={practiceSet.slug}
                className="flex flex-col justify-between border border-kardashev-black/10 bg-kardashev-white p-6 transition-colors hover:border-kardashev-black/30"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="bg-kardashev-black px-2.5 py-0.5 font-medium uppercase tracking-wider text-kardashev-white">
                      {practiceSet.subject}
                    </span>
                    <span className="border border-kardashev-black/15 bg-kardashev-offwhite px-2.5 py-0.5 font-medium text-kardashev-black">
                      {practiceSet.difficulty}
                    </span>
                  </div>

                  <h2 className="mt-4 font-display text-xl font-semibold leading-snug tracking-tight text-kardashev-black">
                    <Link
                      href={`/practice/${practiceSet.slug}`}
                      className="hover:underline"
                    >
                      {practiceSet.title}
                    </Link>
                  </h2>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#595959]">
                    {practiceSet.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-kardashev-black/10 pt-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#595959]">
                    <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    {practiceSet.questions.length} Questions
                  </span>

                  <Link
                    href={`/practice/${practiceSet.slug}`}
                    className={buttonVariants({ size: "sm" })}
                  >
                    <span>Start Quiz</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
