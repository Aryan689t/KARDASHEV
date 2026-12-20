import Link from "next/link";
import { ArrowRight, CheckSquare, Clock } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

interface PracticeSectionProps {
  questionCount: number | null;
  quizCount: number | null;
}

export function PracticeSection({
  questionCount,
  quizCount,
}: PracticeSectionProps) {
  return (
    <section className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-12 md:items-center md:py-24">
        <div className="md:col-span-7">
          <p className="font-serif text-lg italic text-[#595959]">
            Self-Assessment
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-kardashev-black sm:text-4xl">
            Practice UPSC &amp; State PCS MCQs without sign-up friction.
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#595959]">
            Test your conceptual clarity with topic-wise MCQ questions and
            full-length timed mock tests. Review instant scores and detailed
            explanations right after submission.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/practice/questions"
              className={buttonVariants({ size: "lg" })}
            >
              <span>Browse MCQ Questions</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/practice/tests"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>Timed Mock Tests</span>
            </Link>
          </div>
        </div>

        <div className="border border-kardashev-black/15 bg-kardashev-white p-8 md:col-span-5">
          <div className="flex items-center gap-3 text-kardashev-black">
            <CheckSquare className="h-5 w-5" aria-hidden="true" />
            <span className="font-display text-sm font-semibold uppercase tracking-wider">
              Practice Format
            </span>
          </div>
          <ul className="mt-5 space-y-3 border-t border-kardashev-black/10 pt-5 text-sm text-[#595959]">
            <li>• Prelims &amp; State PCS oriented questions</li>
            <li>• Open access — no student account required</li>
            <li>• Instant scoring with answer explanations</li>
            {questionCount !== null && (
              <li className="font-medium text-kardashev-black">
                • {questionCount} published MCQ{" "}
                {questionCount === 1 ? "question" : "questions"} available
              </li>
            )}
            {quizCount !== null && (
              <li className="font-medium text-kardashev-black">
                • {quizCount} timed mock{" "}
                {quizCount === 1 ? "test" : "tests"} ready
              </li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
