"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  getActiveMockTestAttempt,
  saveMockTestAnswer,
  startMockTestAttempt,
  submitMockTestAttempt,
} from "@/services/quizzes.service";
import type {
  AttemptInProgressStateDto,
  FinalizedAttemptResultDto,
  PublishedQuizDetailDto,
} from "@/types/quizzes";

interface MockTestRunnerProps {
  quiz: PublishedQuizDetailDto;
}

const OPTION_LABELS = ["A", "B", "C", "D"] as const;

function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function MockTestRunner({ quiz }: MockTestRunnerProps) {
  const [restoring, setRestoring] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  const [inProgress, setInProgress] =
    useState<AttemptInProgressStateDto | null>(null);
  const [previousResult, setPreviousResult] =
    useState<FinalizedAttemptResultDto | null>(null);
  const [showResultView, setShowResultView] = useState(false);
  const [showReattemptConfirm, setShowReattemptConfirm] = useState(false);
  const [attemptCount, setAttemptCount] = useState<number>(0);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | null>>({});

  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [error, setError] = useState<string | null>(null);

  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const clockOffsetMsRef = useRef<number>(0);
  const autoSubmittedRef = useRef<boolean>(false);

  const applyAttemptState = useCallback(
    (
      state: AttemptInProgressStateDto | FinalizedAttemptResultDto,
      openResultImmediately: boolean
    ) => {
      if (state.attemptCount !== undefined) {
        setAttemptCount(state.attemptCount);
      }

      if (state.status === "in_progress") {
        const serverNowMs = new Date(state.serverNow).getTime();
        clockOffsetMsRef.current = serverNowMs - Date.now();
        const expiresMs = new Date(state.expiresAt).getTime();
        setRemainingSeconds(Math.max(0, (expiresMs - serverNowMs) / 1000));
        autoSubmittedRef.current = false;
        setInProgress(state);
        setShowResultView(false);
        setShowReattemptConfirm(false);
        setAnswers(state.savedAnswers);
        setCurrentIndex(0);
      } else {
        setInProgress(null);
        setPreviousResult(state);
        setShowResultView(openResultImmediately);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const existing = await getActiveMockTestAttempt(quiz.slug);
        if (active && existing) {
          // Restore in-progress attempts directly; for completed attempts, show summary + actions first.
          applyAttemptState(existing, false);
        }
      } catch {
        // Ignore stale session errors on initial load
      } finally {
        if (active) {
          setRestoring(false);
        }
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, [quiz.slug, applyAttemptState]);

  const handleSubmit = useCallback(
    async (isAuto: boolean) => {
      if (!inProgress || submitting) return;
      setSubmitting(true);
      setError(null);
      try {
        const finalized = await submitMockTestAttempt(inProgress.attemptId);
        setInProgress(null);
        setPreviousResult((prev) => ({
          ...finalized,
          attemptCount: finalized.attemptCount ?? prev?.attemptCount ?? attemptCount,
        }));
        setShowResultView(true);
        setConfirmSubmit(false);
      } catch (err) {
        if (isAuto) {
          try {
            const latest = await getActiveMockTestAttempt(quiz.slug);
            if (latest && latest.status !== "in_progress") {
              applyAttemptState(latest, true);
              return;
            }
          } catch {
            // Fall through to error message
          }
        }
        setError(
          err instanceof Error ? err.message : "Failed to submit mock test."
        );
      } finally {
        setSubmitting(false);
      }
    },
    [inProgress, submitting, quiz.slug, attemptCount, applyAttemptState]
  );

  useEffect(() => {
    if (!inProgress) return;

    const expiresMs = new Date(inProgress.expiresAt).getTime();
    const tick = () => {
      const estimatedServerNow = Date.now() + clockOffsetMsRef.current;
      const secs = Math.max(0, (expiresMs - estimatedServerNow) / 1000);
      setRemainingSeconds(secs);
      if (secs <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void handleSubmit(true);
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [inProgress, handleSubmit]);

  async function handleStartNewAttempt() {
    setStarting(true);
    setError(null);
    setSaveState("idle");
    try {
      const started = await startMockTestAttempt(quiz.slug);
      applyAttemptState(started, false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to start mock test."
      );
    } finally {
      setStarting(false);
    }
  }

  async function handleSelectOption(
    questionId: string,
    selectedOptionId: string | null
  ) {
    if (!inProgress || submitting) return;
    setAnswers((prev) => ({ ...prev, [questionId]: selectedOptionId }));
    setSaveState("saving");
    setError(null);

    try {
      await saveMockTestAnswer(inProgress.attemptId, {
        questionId,
        selectedOptionId,
      });
      setSaveState("saved");
    } catch (err) {
      setSaveState("error");
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save answer. Please check your connection."
      );
    }
  }

  const reattemptDialog = showReattemptConfirm ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reattempt-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-kardashev-black/60 p-4"
    >
      <div className="w-full max-w-md space-y-4 border border-kardashev-black bg-kardashev-white p-6 shadow-lg">
        <h3
          id="reattempt-dialog-title"
          className="font-display text-lg font-semibold text-kardashev-black"
        >
          Start a New Attempt?
        </h3>
        <div className="space-y-2 text-sm text-[#595959]">
          <p>
            A new attempt will begin immediately with a fresh{" "}
            <strong className="text-kardashev-black">
              {quiz.durationMinutes ?? 60}-minute
            </strong>{" "}
            timer.
          </p>
          <p>
            Your previous attempt (
            <strong className="text-kardashev-black">
              {previousResult?.score} / {previousResult?.maxScore}
            </strong>
            ) and answers will remain preserved.
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-3 border-t border-kardashev-black/10 pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={starting}
            onClick={() => setShowReattemptConfirm(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={starting}
            onClick={() => void handleStartNewAttempt()}
          >
            {starting ? "Starting..." : "Confirm & Start New Attempt"}
          </Button>
        </div>
      </div>
    </div>
  ) : null;

  if (restoring) {
    return (
      <div className="border border-kardashev-black/15 bg-kardashev-white p-8 text-center text-sm text-[#595959]">
        Checking for active attempt...
      </div>
    );
  }

  // Finalized Score & Review View
  if (previousResult && showResultView && !inProgress) {
    return (
      <>
        {reattemptDialog}
        <div className="space-y-8">
          <section className="border border-kardashev-black/15 bg-kardashev-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-kardashev-black/10 pb-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
                  Mock Test Result ({previousResult.status})
                  {attemptCount > 0 ? ` · Attempt #${attemptCount}` : ""}
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-kardashev-black">
                  Score: {previousResult.score} / {previousResult.maxScore}
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowResultView(false)}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Test Overview</span>
                </Button>
                <Button
                  type="button"
                  onClick={() => setShowReattemptConfirm(true)}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reattempt Test</span>
                </Button>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="border border-kardashev-black/10 bg-kardashev-offwhite p-4">
                <dt className="text-xs text-[#595959]">Total Questions</dt>
                <dd className="mt-1 font-display text-xl font-semibold text-kardashev-black">
                  {previousResult.totalQuestions}
                </dd>
              </div>
              <div className="border border-emerald-700/20 bg-emerald-50 p-4">
                <dt className="text-xs text-emerald-900">Correct</dt>
                <dd className="mt-1 font-display text-xl font-semibold text-emerald-900">
                  {previousResult.correctCount}
                </dd>
              </div>
              <div className="border border-red-700/20 bg-red-50 p-4">
                <dt className="text-xs text-red-900">Incorrect</dt>
                <dd className="mt-1 font-display text-xl font-semibold text-red-900">
                  {previousResult.incorrectCount}
                </dd>
              </div>
              <div className="border border-kardashev-black/10 bg-kardashev-offwhite p-4">
                <dt className="text-xs text-[#595959]">Unattempted</dt>
                <dd className="mt-1 font-display text-xl font-semibold text-kardashev-black">
                  {previousResult.unattemptedCount}
                </dd>
              </div>
            </dl>
          </section>

          <section className="space-y-4">
            <h3 className="font-display text-xl font-semibold text-kardashev-black">
              Detailed Answer Review
            </h3>

            {previousResult.breakdown.map((item, idx) => (
              <article
                key={item.questionId}
                className="space-y-4 border border-kardashev-black/15 bg-kardashev-white p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-kardashev-black">
                    Question {idx + 1} ·{" "}
                    <span className="capitalize">{item.difficulty}</span>
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 font-medium",
                      item.selectedOptionId === null
                        ? "border border-kardashev-black/20 text-[#595959]"
                        : item.isCorrect
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-red-100 text-red-900"
                    )}
                  >
                    {item.selectedOptionId === null ? (
                      "Unattempted (0.00)"
                    ) : item.isCorrect ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Correct (+{item.marksAwarded})</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Incorrect ({item.marksAwarded})</span>
                      </>
                    )}
                  </span>
                </div>

                <p className="text-sm font-medium leading-relaxed text-kardashev-black sm:text-base">
                  {item.questionText}
                </p>

                <div className="space-y-2">
                  {item.options.map((opt, optIdx) => {
                    const isSelected = item.selectedOptionId === opt.id;
                    const isCorrectOpt = item.correctOptionId === opt.id;
                    return (
                      <div
                        key={opt.id}
                        className={cn(
                          "border px-3 py-2 text-sm",
                          isCorrectOpt
                            ? "border-emerald-700 bg-emerald-50 text-emerald-950"
                            : isSelected
                              ? "border-red-700 bg-red-50 text-red-950"
                              : "border-kardashev-black/10 text-[#595959]"
                        )}
                      >
                        <span className="font-semibold">
                          {OPTION_LABELS[optIdx] ?? optIdx + 1}.{" "}
                        </span>
                        {opt.optionText}
                      </div>
                    );
                  })}
                </div>

                {item.explanation && (
                  <div className="border-t border-kardashev-black/10 pt-3 text-xs leading-relaxed text-[#262626]">
                    <span className="font-semibold uppercase tracking-wider text-[#595959]">
                      Explanation:{" "}
                    </span>
                    {item.explanation}
                  </div>
                )}
              </article>
            ))}
          </section>
        </div>
      </>
    );
  }

  // Active Timed Attempt View
  if (inProgress) {
    const questions = inProgress.questions;
    const currentQuestion = questions[currentIndex];
    const selectedOptionId = answers[currentQuestion.questionId] ?? null;
    const answeredCount = questions.filter((q) =>
      Boolean(answers[q.questionId])
    ).length;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border border-kardashev-black bg-kardashev-black px-5 py-3 text-kardashev-white">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>Time Remaining:</span>
            <span className="font-mono text-base font-bold">
              {formatCountdown(remainingSeconds)}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span>
              {saveState === "saving"
                ? "Saving answer..."
                : saveState === "saved"
                  ? "All changes saved"
                  : saveState === "error"
                    ? "Save failed"
                    : "Autosave enabled"}
            </span>
            <span>
              Answered: {answeredCount}/{questions.length}
            </span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="border border-red-700/30 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 border border-kardashev-black/15 bg-kardashev-white p-6 lg:col-span-8">
            <div className="flex items-center justify-between text-xs text-[#595959]">
              <span>
                Question {currentIndex + 1} of {questions.length} ·{" "}
                <span className="capitalize">{currentQuestion.difficulty}</span>
              </span>
              <span>
                +{currentQuestion.marks} / -{currentQuestion.negativeMarks}
              </span>
            </div>

            <p className="text-base font-medium leading-relaxed text-kardashev-black sm:text-lg">
              {currentQuestion.questionText}
            </p>

            <fieldset className="space-y-3" disabled={submitting}>
              <legend className="sr-only">Select an answer</legend>
              {currentQuestion.options.map((option, optIdx) => {
                const isSelected = selectedOptionId === option.id;
                return (
                  <label
                    key={option.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 border p-4 text-sm transition-colors",
                      isSelected
                        ? "border-kardashev-black bg-kardashev-offwhite"
                        : "border-kardashev-black/15 bg-kardashev-white hover:border-kardashev-black/40"
                    )}
                  >
                    <input
                      type="radio"
                      name={`q-${currentQuestion.questionId}`}
                      value={option.id}
                      checked={isSelected}
                      onChange={() =>
                        void handleSelectOption(
                          currentQuestion.questionId,
                          option.id
                        )
                      }
                      className="mt-0.5 h-4 w-4 accent-kardashev-black"
                    />
                    <span className="font-semibold">
                      {OPTION_LABELS[optIdx] ?? optIdx + 1}.
                    </span>
                    <span className="flex-1 leading-relaxed">
                      {option.optionText}
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-kardashev-black/10 pt-4">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentIndex === questions.length - 1}
                  onClick={() =>
                    setCurrentIndex((i) =>
                      Math.min(questions.length - 1, i + 1)
                    )
                  }
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>

              {selectedOptionId && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    void handleSelectOption(currentQuestion.questionId, null)
                  }
                >
                  Clear Response
                </Button>
              )}
            </div>
          </div>

          <aside className="space-y-5 border border-kardashev-black/15 bg-kardashev-white p-5 lg:col-span-4">
            <div>
              <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-kardashev-black">
                Question Palette
              </h2>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isAnswered = Boolean(answers[q.questionId]);
                  const isCurrent = idx === currentIndex;
                  return (
                    <button
                      key={q.questionId}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={cn(
                        "h-9 border text-xs font-semibold transition-colors",
                        isCurrent
                          ? "border-kardashev-black ring-2 ring-kardashev-black"
                          : "border-kardashev-black/20",
                        isAnswered
                          ? "bg-kardashev-black text-kardashev-white"
                          : "bg-kardashev-offwhite text-kardashev-black hover:border-kardashev-black"
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-kardashev-black/10 pt-4">
              {!confirmSubmit ? (
                <Button
                  type="button"
                  className="w-full"
                  disabled={submitting}
                  onClick={() => setConfirmSubmit(true)}
                >
                  Submit Mock Test
                </Button>
              ) : (
                <div className="space-y-3 border border-kardashev-black/20 bg-kardashev-offwhite p-3 text-xs">
                  <p className="font-medium text-kardashev-black">
                    Submit test now? You answered {answeredCount} of{" "}
                    {questions.length} questions.
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={submitting}
                      onClick={() => void handleSubmit(false)}
                    >
                      {submitting ? "Submitting..." : "Confirm Submit"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={submitting}
                      onClick={() => setConfirmSubmit(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // Instructions & Previous Attempt Overview Screen
  return (
    <>
      {reattemptDialog}
      <div className="space-y-6">
        {previousResult && (
          <section
            aria-label="Previous Attempt Summary"
            className="space-y-4 border border-kardashev-black bg-kardashev-white p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
                  Previous Attempt Completed ({previousResult.status})
                  {attemptCount > 0 ? ` · Total Attempts: ${attemptCount}` : ""}
                </p>
                <p className="mt-1 font-display text-xl font-semibold text-kardashev-black">
                  Previous Score: {previousResult.score} /{" "}
                  {previousResult.maxScore}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowResultView(true)}
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>View Previous Result</span>
                </Button>
                <Button
                  type="button"
                  disabled={starting || quiz.questionCount === 0}
                  onClick={() => setShowReattemptConfirm(true)}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reattempt Test</span>
                </Button>
              </div>
            </div>
          </section>
        )}

        <div className="space-y-6 border border-kardashev-black/15 bg-kardashev-white p-6 sm:p-8">
          <div className="space-y-2 border-b border-kardashev-black/10 pb-4">
            <h2 className="font-display text-xl font-semibold text-kardashev-black">
              Instructions &amp; Timing
            </h2>
            <p className="text-sm text-[#595959]">
              {quiz.questionCount} Questions · {quiz.durationMinutes} Minutes ·
              Server-enforced countdown &amp; autosave
            </p>
          </div>

          {quiz.instructions ? (
            <p className="whitespace-pre-line text-sm leading-relaxed text-[#262626]">
              {quiz.instructions}
            </p>
          ) : (
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#595959]">
              <li>
                Your timer starts on the server when you begin the mock test.
              </li>
              <li>
                Selected answers autosave automatically and survive page
                refreshes.
              </li>
              <li>
                When time expires, the test is finalized automatically using
                your saved answers.
              </li>
              <li>
                Correct answers and explanations are shown only after final
                submission.
              </li>
            </ul>
          )}

          {error && (
            <div
              role="alert"
              className="border border-red-700/30 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          {!previousResult && (
            <div className="border-t border-kardashev-black/10 pt-4">
              <Button
                type="button"
                disabled={starting || quiz.questionCount === 0}
                onClick={() => void handleStartNewAttempt()}
              >
                {starting ? "Starting..." : "Start Mock Test"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
