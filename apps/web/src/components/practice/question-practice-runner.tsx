"use client";

import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { checkPublicQuestionAnswer } from "@/services/questions.service";
import type {
  CheckQuestionAnswerResultDto,
  PublicQuestionDto,
} from "@/types/questions";

interface QuestionPracticeRunnerProps {
  question: PublicQuestionDto;
}

const OPTION_LABELS = ["A", "B", "C", "D"] as const;

export function QuestionPracticeRunner({
  question,
}: QuestionPracticeRunnerProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckQuestionAnswerResultDto | null>(
    null
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedOptionId || result) return;

    setSubmitting(true);
    setError(null);
    try {
      const checked = await checkPublicQuestionAnswer(
        question.slug,
        selectedOptionId
      );
      setResult(checked);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to verify your answer."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setSelectedOptionId(null);
    setResult(null);
    setError(null);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 border border-kardashev-black/15 bg-kardashev-white p-6 sm:p-8"
    >
      <div className="space-y-2">
        <p className="text-base font-medium leading-relaxed text-kardashev-black sm:text-lg">
          {question.questionText}
        </p>
        <p className="text-xs text-[#595959]">
          Marks: +{question.marks} · Negative marks: -{question.negativeMarks}
        </p>
      </div>

      <fieldset className="space-y-3" disabled={Boolean(result) || submitting}>
        <legend className="sr-only">Choose one option</legend>
        {question.options.map((option, index) => {
          const isSelected = selectedOptionId === option.id;
          const isCorrectOption = result?.correctOptionId === option.id;
          const isWrongSelection =
            result && isSelected && !result.isCorrect && !isCorrectOption;

          return (
            <label
              key={option.id}
              className={cn(
                "flex cursor-pointer items-start gap-3 border p-4 text-sm transition-colors",
                !result &&
                  isSelected &&
                  "border-kardashev-black bg-kardashev-offwhite",
                !result &&
                  !isSelected &&
                  "border-kardashev-black/15 bg-kardashev-white hover:border-kardashev-black/40",
                result &&
                  isCorrectOption &&
                  "border-emerald-700 bg-emerald-50 text-emerald-950",
                isWrongSelection && "border-red-700 bg-red-50 text-red-950",
                result &&
                  !isCorrectOption &&
                  !isWrongSelection &&
                  "border-kardashev-black/10 bg-kardashev-white text-[#595959]"
              )}
            >
              <input
                type="radio"
                name="questionOption"
                value={option.id}
                checked={isSelected}
                onChange={() => setSelectedOptionId(option.id)}
                className="mt-0.5 h-4 w-4 accent-kardashev-black"
              />
              <span className="font-semibold">
                {OPTION_LABELS[index] ?? index + 1}.
              </span>
              <span className="flex-1 leading-relaxed">
                {option.optionText}
              </span>
            </label>
          );
        })}
      </fieldset>

      {error && (
        <div
          role="alert"
          className="border border-red-700/30 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {result && (
        <div
          role="status"
          className={cn(
            "space-y-3 border p-5 text-sm",
            result.isCorrect
              ? "border-emerald-700/40 bg-emerald-50 text-emerald-950"
              : "border-red-700/40 bg-red-50 text-red-950"
          )}
        >
          <div className="flex items-center gap-2 font-semibold">
            {result.isCorrect ? (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Correct Answer</span>
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4" aria-hidden="true" />
                <span>Incorrect Answer</span>
              </>
            )}
          </div>
          {result.explanation ? (
            <div className="border-t border-current/15 pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider opacity-80">
                Explanation
              </p>
              <p className="mt-1 whitespace-pre-line leading-relaxed">
                {result.explanation}
              </p>
            </div>
          ) : (
            <p className="text-xs opacity-80">
              No additional explanation was provided for this question.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-kardashev-black/10 pt-4">
        {!result ? (
          <Button
            type="submit"
            disabled={!selectedOptionId || submitting}
          >
            {submitting ? "Checking..." : "Submit Answer"}
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </Button>
        )}
      </div>
    </form>
  );
}
