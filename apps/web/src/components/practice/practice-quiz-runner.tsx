"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PracticeQuestion } from "@/types/content";

interface PracticeQuizRunnerProps {
  questions: PracticeQuestion[];
}

export function PracticeQuizRunner({ questions }: PracticeQuizRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string>
  >({});
  const [checkedQuestions, setCheckedQuestions] = useState<
    Record<string, boolean>
  >({});
  const [isFinished, setIsFinished] = useState(false);
  const [showReview, setShowReview] = useState(false);

  if (questions.length === 0) {
    return (
      <div className="border border-kardashev-black/15 bg-kardashev-white p-8 text-center text-sm text-[#595959]">
        No questions are available in this practice set yet.
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const selectedOptionId = selectedOptions[currentQuestion.id];
  const isChecked = Boolean(checkedQuestions[currentQuestion.id]);
  const isLastQuestion = currentIndex === questions.length - 1;

  const totalQuestions = questions.length;
  const answeredCount = questions.filter((q) => Boolean(selectedOptions[q.id])).length;
  const unansweredCount = totalQuestions - answeredCount;

  const results = questions.reduce(
    (acc, question) => {
      const chosen = selectedOptions[question.id];
      if (!chosen) {
        acc.unattempted += 1;
      } else if (chosen === question.correctOptionId) {
        acc.correct += 1;
      } else {
        acc.incorrect += 1;
      }
      return acc;
    },
    { correct: 0, incorrect: 0, unattempted: 0 }
  );

  const scorePercentage = Math.round((results.correct / totalQuestions) * 100);

  function handleSelectOption(optionId: string) {
    if (isChecked) return;
    setSelectedOptions((prev) => ({
      ...prev,
      [currentQuestion.id]: optionId,
    }));
  }

  function handleSubmitAnswer() {
    if (!selectedOptionId) return;
    setCheckedQuestions((prev) => ({
      ...prev,
      [currentQuestion.id]: true,
    }));
  }

  function handleRestart() {
    setCurrentIndex(0);
    setSelectedOptions({});
    setCheckedQuestions({});
    setIsFinished(false);
    setShowReview(false);
  }

  if (isFinished) {
    return (
      <div className="space-y-8">
        <section
          aria-label="Quiz results summary"
          className="border border-kardashev-black/15 bg-kardashev-white p-6 sm:p-8"
        >
          <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
            Session Summary (Local Attempt)
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-kardashev-black">
            Final Score: {results.correct} / {totalQuestions} ({scorePercentage}
            %)
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-kardashev-black/10 py-6 sm:grid-cols-4">
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#595959]">
                Total Questions
              </dt>
              <dd className="mt-1 font-display text-2xl font-semibold text-kardashev-black">
                {totalQuestions}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#595959]">
                Correct
              </dt>
              <dd className="mt-1 font-display text-2xl font-semibold text-kardashev-black">
                {results.correct}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#595959]">
                Incorrect
              </dt>
              <dd className="mt-1 font-display text-2xl font-semibold text-kardashev-black">
                {results.incorrect}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#595959]">
                Unattempted
              </dt>
              <dd className="mt-1 font-display text-2xl font-semibold text-[#595959]">
                {results.unattempted}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Button
              type="button"
              onClick={() => setShowReview((prev) => !prev)}
            >
              {showReview ? "Hide Answer Review" : "Review Answers"}
            </Button>
            <Button type="button" variant="outline" onClick={handleRestart}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry Quiz</span>
            </Button>
            <Link
              href="/practice"
              className="text-sm font-medium text-kardashev-black underline-offset-4 hover:underline"
            >
              All Practice Sets
            </Link>
          </div>
        </section>

        {showReview && (
          <section aria-label="Answer review" className="space-y-4">
            {questions.map((question, index) => {
              const chosenId = selectedOptions[question.id];
              const isCorrect = chosenId === question.correctOptionId;
              const chosenLabel =
                question.options.find((o) => o.id === chosenId)?.label ??
                "Unattempted";
              const correctLabel =
                question.options.find((o) => o.id === question.correctOptionId)
                  ?.label ?? "";

              return (
                <article
                  key={question.id}
                  className="border border-kardashev-black/15 bg-kardashev-white p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium uppercase tracking-wider text-[#595959]">
                      Question {index + 1}
                    </span>
                    <span className="font-medium text-kardashev-black">
                      {!chosenId
                        ? "Unattempted"
                        : isCorrect
                          ? "Correct"
                          : "Incorrect"}
                    </span>
                  </div>
                  <p className="mt-2 font-medium text-kardashev-black">
                    {question.prompt}
                  </p>
                  <div className="mt-3 space-y-1 text-sm text-[#595959]">
                    <p>
                      Your answer:{" "}
                      <span className="font-medium text-kardashev-black">
                        {chosenLabel}
                      </span>
                    </p>
                    <p>
                      Correct answer:{" "}
                      <span className="font-medium text-kardashev-black">
                        {correctLabel}
                      </span>
                    </p>
                  </div>
                  <p className="mt-3 border-t border-kardashev-black/10 pt-3 text-sm leading-relaxed text-[#595959]">
                    {question.explanation}
                  </p>
                </article>
              );
            })}
          </section>
        )}
      </div>
    );
  }

  const isCurrentCorrect =
    isChecked && selectedOptionId === currentQuestion.correctOptionId;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-kardashev-black/15 bg-kardashev-white p-4">
        <nav
          aria-label="Question navigation"
          className="flex flex-wrap items-center gap-2"
        >
          {questions.map((question, index) => {
            const isCurrent = index === currentIndex;
            const hasSelection = Boolean(selectedOptions[question.id]);
            const checked = Boolean(checkedQuestions[question.id]);
            const correct =
              checked &&
              selectedOptions[question.id] === question.correctOptionId;

            return (
              <button
                key={question.id}
                type="button"
                onClick={() => setCurrentIndex(index)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Question ${index + 1}${
                  checked
                    ? correct
                      ? ", answered correctly"
                      : ", answered incorrectly"
                    : hasSelection
                      ? ", answer selected"
                      : ", unanswered"
                }`}
                className={cn(
                  "flex h-9 w-9 items-center justify-center border text-xs font-medium transition-colors",
                  isCurrent
                    ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
                    : checked
                      ? "border-kardashev-black/40 bg-kardashev-offwhite text-kardashev-black"
                      : hasSelection
                        ? "border-kardashev-black/30 bg-kardashev-white text-kardashev-black"
                        : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40"
                )}
              >
                {index + 1}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 text-xs text-[#595959]">
          <span>
            {answeredCount} of {totalQuestions} selected
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsFinished(true)}
          >
            Finish Quiz
          </Button>
        </div>
      </div>

      <section
        aria-label={`Question ${currentIndex + 1} of ${totalQuestions}`}
        className="border border-kardashev-black/15 bg-kardashev-white p-6 sm:p-8"
      >
        <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
          Question {currentIndex + 1} of {totalQuestions}
        </p>

        <h2 className="mt-3 font-display text-xl font-semibold leading-snug text-kardashev-black sm:text-2xl">
          {currentQuestion.prompt}
        </h2>

        <fieldset className="mt-6 space-y-3" disabled={isChecked}>
          <legend className="sr-only">Answer options</legend>
          {currentQuestion.options.map((option, optionIndex) => {
            const letter = String.fromCharCode(65 + optionIndex);
            const isSelected = selectedOptionId === option.id;
            const isCorrectOption =
              option.id === currentQuestion.correctOptionId;

            return (
              <label
                key={option.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 border p-4 text-sm transition-colors",
                  isChecked && isCorrectOption
                    ? "border-kardashev-black bg-kardashev-offwhite font-medium text-kardashev-black"
                    : isChecked && isSelected && !isCorrectOption
                      ? "border-kardashev-black/40 bg-kardashev-white text-[#595959]"
                      : isSelected
                        ? "border-kardashev-black bg-kardashev-offwhite text-kardashev-black"
                        : "border-kardashev-black/15 bg-kardashev-white text-kardashev-black hover:border-kardashev-black/40",
                  isChecked && "cursor-default"
                )}
              >
                <input
                  type="radio"
                  name={`question-${currentQuestion.id}`}
                  value={option.id}
                  checked={isSelected}
                  onChange={() => handleSelectOption(option.id)}
                  className="mt-0.5 h-4 w-4 accent-kardashev-black"
                />
                <span className="font-display font-semibold">{letter}.</span>
                <span className="flex-1 leading-relaxed">{option.label}</span>
              </label>
            );
          })}
        </fieldset>

        {isChecked && (
          <div
            role="status"
            className="mt-6 border border-kardashev-black/20 bg-kardashev-offwhite p-5"
          >
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-kardashev-black">
              {isCurrentCorrect ? (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Correct Answer</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Incorrect — Correct option is{" "}
                    {String.fromCharCode(
                      65 +
                        currentQuestion.options.findIndex(
                          (o) => o.id === currentQuestion.correctOptionId
                        )
                    )}
                  </span>
                </>
              )}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#595959]">
              {currentQuestion.explanation}
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-kardashev-black/10 pt-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </Button>

            {!isChecked ? (
              <Button
                type="button"
                disabled={!selectedOptionId}
                onClick={handleSubmitAnswer}
              >
                Submit Answer
              </Button>
            ) : (
              <Button type="button" variant="ghost" onClick={handleRestart}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restart</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {!isLastQuestion ? (
              <Button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) =>
                    Math.min(questions.length - 1, prev + 1)
                  )
                }
              >
                <span>Next Question</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button type="button" onClick={() => setIsFinished(true)}>
                <span>
                  View Results
                  {unansweredCount > 0 ? ` (${unansweredCount} unanswered)` : ""}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
