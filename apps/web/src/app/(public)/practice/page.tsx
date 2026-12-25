import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, Clock } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Practice & Mock Tests",
  description:
    "Choose between topic-wise UPSC Prelims practice questions with instant explanations or full-length timed mock tests.",
};

export default function PracticePage() {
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
            Practice &amp; Mock Tests
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#595959] sm:text-lg">
            Strengthen Prelims accuracy with two complementary modes: untimed
            individual questions for concept mastery, and timed mock tests for
            examination pacing.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <article className="flex flex-col justify-between border border-kardashev-black/10 bg-kardashev-white p-6 sm:p-8">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="bg-kardashev-black px-2.5 py-0.5 text-xs font-medium uppercase tracking-wider text-kardashev-white">
                  Untimed Mode
                </span>
                <BookOpenCheck
                  className="h-5 w-5 text-kardashev-black"
                  aria-hidden="true"
                />
              </div>

              <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight text-kardashev-black">
                Individual Question Bank
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#595959] sm:text-base">
                Practise individual MCQs at your own pace. Filter by subject
                category and difficulty level (foundation, moderate, or
                advanced) and check server-verified answers and explanations
                after each question.
              </p>

              <ul className="mt-5 space-y-2 border-t border-kardashev-black/10 pt-4 text-sm text-[#595959]">
                <li>• No countdown timer — focus on conceptual clarity</li>
                <li>• Filter by subject, difficulty, or keyword search</li>
                <li>• Immediate answer verification and explanation</li>
              </ul>
            </div>

            <div className="mt-8">
              <Link
                href="/practice/questions"
                className={buttonVariants({ size: "lg" })}
              >
                <span>Browse Question Bank</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          <article className="flex flex-col justify-between border border-kardashev-black/10 bg-kardashev-white p-6 sm:p-8">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="border border-kardashev-black/20 bg-kardashev-offwhite px-2.5 py-0.5 text-xs font-medium uppercase tracking-wider text-kardashev-black">
                  Exam Simulation
                </span>
                <Clock
                  className="h-5 w-5 text-kardashev-black"
                  aria-hidden="true"
                />
              </div>

              <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight text-kardashev-black">
                Timed Mock Tests
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#595959] sm:text-base">
                Attempt structured multi-question tests under real UPSC Prelims
                time pressure. Attempts are tracked in your session and scored
                authoritatively on submission with a complete question-by-question
                review.
              </p>

              <ul className="mt-5 space-y-2 border-t border-kardashev-black/10 pt-4 text-sm text-[#595959]">
                <li>• Fixed duration timer with server-validated submission</li>
                <li>• Negative-marking and score breakdown summary</li>
                <li>• Full answer key and explanations after completion</li>
              </ul>
            </div>

            <div className="mt-8">
              <Link
                href="/practice/tests"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <span>View Timed Mock Tests</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>
        </div>

        <div className="mt-8 border border-kardashev-black/10 bg-kardashev-white p-6">
          <h2 className="font-display text-lg font-semibold text-kardashev-black">
            Which mode should you choose?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#595959]">
            Start with the{" "}
            <Link
              href="/practice/questions"
              className="font-medium text-kardashev-black underline underline-offset-4"
            >
              Question Bank
            </Link>{" "}
            immediately after studying a topic to test retention without time
            stress. Switch to{" "}
            <Link
              href="/practice/tests"
              className="font-medium text-kardashev-black underline underline-offset-4"
            >
              Timed Mock Tests
            </Link>{" "}
            to build speed, elimination discipline, and stamina across mixed
            questions.
          </p>
        </div>
      </div>
    </section>
  );
}
