import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { AttemptStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/errorHandler";

const GRACE_WINDOW_MS = 10_000;

export function generateAttemptToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashAttemptToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function verifyAttemptToken(
  rawToken: string | undefined,
  storedHash: string
): boolean {
  if (!rawToken || rawToken.trim().length === 0) {
    return false;
  }
  const computed = Buffer.from(hashAttemptToken(rawToken.trim()), "utf8");
  const expected = Buffer.from(storedHash, "utf8");
  if (computed.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(computed, expected);
}

function toBasisPoints(value: unknown): number {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

function formatBasisPoints(basisPoints: number): string {
  return (basisPoints / 100).toFixed(2);
}

export interface AttemptQuestionPublic {
  questionId: string;
  displayOrder: number;
  slug: string;
  questionText: string;
  difficulty: string;
  topic: string | null;
  marks: string;
  negativeMarks: string;
  options: Array<{
    id: string;
    optionText: string;
    displayOrder: number;
  }>;
}

export interface AttemptQuestionResult extends AttemptQuestionPublic {
  selectedOptionId: string | null;
  correctOptionId: string | null;
  isCorrect: boolean;
  marksAwarded: string;
  explanation: string | null;
}

export interface FinalizedAttemptResult {
  attemptId: string;
  quizId: string;
  quizSlug: string;
  quizTitle: string;
  status: Exclude<AttemptStatus, "in_progress">;
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  score: string;
  maxScore: string;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  totalQuestions: number;
  breakdown: AttemptQuestionResult[];
}

export function createQuizAttemptService(db = prisma) {
  return {
  async startAttempt(quizSlug: string) {
    const quiz = await db.quiz.findFirst({
      where: {
        slug: quizSlug,
        status: "published",
        deletedAt: null,
      },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        instructions: true,
        durationMinutes: true,
        quizQuestions: {
          orderBy: { displayOrder: "asc" },
          select: {
            displayOrder: true,
            marksOverride: true,
            negativeMarksOverride: true,
            question: {
              select: {
                id: true,
                slug: true,
                questionText: true,
                difficulty: true,
                topic: true,
                marks: true,
                negativeMarks: true,
                status: true,
                options: {
                  orderBy: { displayOrder: "asc" },
                  select: {
                    id: true,
                    optionText: true,
                    displayOrder: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!quiz) {
      throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
    }

    if (!quiz.durationMinutes || quiz.durationMinutes < 1) {
      throw new AppError(
        400,
        "QUIZ_NOT_READY",
        "This mock test does not have a valid duration configured."
      );
    }

    const publishedQuestions = quiz.quizQuestions.filter(
      (qq) => qq.question.status === "published"
    );
    if (publishedQuestions.length === 0) {
      throw new AppError(
        400,
        "QUIZ_NOT_READY",
        "This mock test has no published questions available."
      );
    }

    const rawToken = generateAttemptToken();
    const attemptTokenHash = hashAttemptToken(rawToken);
    const startedAt = new Date();
    const expiresAt = new Date(
      startedAt.getTime() + quiz.durationMinutes * 60_000
    );

    const created = await db.quizAttempt.create({
      data: {
        quizId: quiz.id,
        attemptTokenHash,
        status: "in_progress",
        startedAt,
        expiresAt,
      },
      select: {
        id: true,
        status: true,
        startedAt: true,
        expiresAt: true,
      },
    });

    const questions: AttemptQuestionPublic[] = publishedQuestions.map((qq) => {
      const effectiveMarks = qq.marksOverride ?? qq.question.marks;
      const effectiveNeg =
        qq.negativeMarksOverride ?? qq.question.negativeMarks;
      return {
        questionId: qq.question.id,
        displayOrder: qq.displayOrder,
        slug: qq.question.slug,
        questionText: qq.question.questionText,
        difficulty: qq.question.difficulty,
        topic: qq.question.topic,
        marks: Number(effectiveMarks).toFixed(2),
        negativeMarks: Number(effectiveNeg).toFixed(2),
        options: qq.question.options.map((o) => ({
          id: o.id,
          optionText: o.optionText,
          displayOrder: o.displayOrder,
        })),
      };
    });

    return {
      attemptId: created.id,
      attemptToken: rawToken,
      status: created.status,
      startedAt: created.startedAt.toISOString(),
      expiresAt: created.expiresAt.toISOString(),
      serverNow: new Date().toISOString(),
      quiz: {
        id: quiz.id,
        title: quiz.title,
        slug: quiz.slug,
        description: quiz.description,
        instructions: quiz.instructions,
        durationMinutes: quiz.durationMinutes,
      },
      questions,
      savedAnswers: {} as Record<string, string | null>,
    };
  },

  async saveAnswer(
    attemptId: string,
    rawToken: string | undefined,
    input: { questionId: string; selectedOptionId: string | null }
  ) {
    const attempt = await db.quizAttempt.findUnique({
      where: { id: attemptId },
      select: {
        id: true,
        quizId: true,
        attemptTokenHash: true,
        status: true,
        expiresAt: true,
      },
    });

    if (!attempt) {
      throw new AppError(404, "ATTEMPT_NOT_FOUND", "Attempt not found.");
    }

    if (!verifyAttemptToken(rawToken, attempt.attemptTokenHash)) {
      throw new AppError(
        403,
        "ATTEMPT_UNAUTHORIZED",
        "Invalid or missing attempt token."
      );
    }

    if (attempt.status !== "in_progress") {
      throw new AppError(
        409,
        "ATTEMPT_FINALIZED",
        "Cannot modify answers after the attempt has been finalized."
      );
    }

    const now = new Date();
    if (now.getTime() > attempt.expiresAt.getTime()) {
      throw new AppError(
        409,
        "ATTEMPT_EXPIRED",
        "Time has expired for this mock test. No further answer changes are accepted."
      );
    }

    const quizQuestion = await db.quizQuestion.findUnique({
      where: {
        quizId_questionId: {
          quizId: attempt.quizId,
          questionId: input.questionId,
        },
      },
      select: {
        question: {
          select: {
            id: true,
            options: {
              select: { id: true },
            },
          },
        },
      },
    });

    if (!quizQuestion) {
      throw new AppError(
        400,
        "INVALID_QUESTION",
        "Question does not belong to this mock test."
      );
    }

    if (
      input.selectedOptionId !== null &&
      !quizQuestion.question.options.some(
        (opt) => opt.id === input.selectedOptionId
      )
    ) {
      throw new AppError(
        400,
        "INVALID_OPTION",
        "Selected option does not belong to this question."
      );
    }

    const saved = await db.quizAnswer.upsert({
      where: {
        attemptId_questionId: {
          attemptId,
          questionId: input.questionId,
        },
      },
      create: {
        attemptId,
        questionId: input.questionId,
        selectedOptionId: input.selectedOptionId,
      },
      update: {
        selectedOptionId: input.selectedOptionId,
      },
      select: {
        questionId: true,
        selectedOptionId: true,
        updatedAt: true,
      },
    });

    return {
      attemptId,
      questionId: saved.questionId,
      selectedOptionId: saved.selectedOptionId,
      updatedAt: saved.updatedAt.toISOString(),
      serverNow: new Date().toISOString(),
    };
  },

  async finalizeAttempt(
    attemptId: string,
    rawToken: string | undefined,
    mode: "submit" | "auto"
  ): Promise<FinalizedAttemptResult> {
    const attempt = await db.quizAttempt.findUnique({
      where: { id: attemptId },
      include: {
        quiz: {
          select: {
            id: true,
            slug: true,
            title: true,
            quizQuestions: {
              orderBy: { displayOrder: "asc" },
              select: {
                displayOrder: true,
                marksOverride: true,
                negativeMarksOverride: true,
                question: {
                  select: {
                    id: true,
                    slug: true,
                    questionText: true,
                    explanation: true,
                    difficulty: true,
                    topic: true,
                    marks: true,
                    negativeMarks: true,
                    options: {
                      orderBy: { displayOrder: "asc" },
                      select: {
                        id: true,
                        optionText: true,
                        isCorrect: true,
                        displayOrder: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        answers: {
          select: {
            questionId: true,
            selectedOptionId: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!attempt) {
      throw new AppError(404, "ATTEMPT_NOT_FOUND", "Attempt not found.");
    }

    if (!verifyAttemptToken(rawToken, attempt.attemptTokenHash)) {
      throw new AppError(
        403,
        "ATTEMPT_UNAUTHORIZED",
        "Invalid or missing attempt token."
      );
    }

    if (attempt.status !== "in_progress") {
      if (mode === "submit") {
        throw new AppError(
          409,
          "ATTEMPT_ALREADY_SUBMITTED",
          "This mock test attempt has already been finalized."
        );
      }
      return buildGradedResult(
        attempt,
        attempt.status,
        attempt.submittedAt ?? attempt.expiresAt
      );
    }

    const now = new Date();
    const withinGraceWindow =
      now.getTime() <= attempt.expiresAt.getTime() + GRACE_WINDOW_MS;
    const finalStatus: Exclude<AttemptStatus, "in_progress"> =
      mode === "submit" && withinGraceWindow ? "submitted" : "expired";

    const computed = computeAttemptScoring(attempt);

    const updated = await db.$transaction(async (tx) => {
      const res = await tx.quizAttempt.updateMany({
        where: {
          id: attemptId,
          status: "in_progress",
        },
        data: {
          status: finalStatus,
          submittedAt: now,
          score: computed.score,
          correctCount: computed.correctCount,
          incorrectCount: computed.incorrectCount,
          unattemptedCount: computed.unattemptedCount,
        },
      });
      return res.count;
    });

    if (updated === 0) {
      if (mode === "submit") {
        throw new AppError(
          409,
          "ATTEMPT_ALREADY_SUBMITTED",
          "This mock test attempt has already been finalized."
        );
      }
      const latest = await db.quizAttempt.findUnique({
        where: { id: attemptId },
        include: {
          quiz: {
            select: {
              id: true,
              slug: true,
              title: true,
              quizQuestions: {
                orderBy: { displayOrder: "asc" },
                select: {
                  displayOrder: true,
                  marksOverride: true,
                  negativeMarksOverride: true,
                  question: {
                    select: {
                      id: true,
                      slug: true,
                      questionText: true,
                      explanation: true,
                      difficulty: true,
                      topic: true,
                      marks: true,
                      negativeMarks: true,
                      options: {
                        orderBy: { displayOrder: "asc" },
                        select: {
                          id: true,
                          optionText: true,
                          isCorrect: true,
                          displayOrder: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          answers: {
            select: {
              questionId: true,
              selectedOptionId: true,
              updatedAt: true,
            },
          },
        },
      });
      if (!latest || latest.status === "in_progress") {
        throw new AppError(
          409,
          "ATTEMPT_ALREADY_SUBMITTED",
          "This mock test attempt has already been finalized."
        );
      }
      return buildGradedResult(
        latest,
        latest.status,
        latest.submittedAt ?? latest.expiresAt
      );
    }

    return buildGradedResult(attempt, finalStatus, now);
  },

  async getAttemptState(attemptId: string, rawToken: string | undefined) {
    const attempt = await db.quizAttempt.findUnique({
      where: { id: attemptId },
      include: {
        quiz: {
          select: {
            id: true,
            slug: true,
            title: true,
            description: true,
            instructions: true,
            durationMinutes: true,
            quizQuestions: {
              orderBy: { displayOrder: "asc" },
              select: {
                displayOrder: true,
                marksOverride: true,
                negativeMarksOverride: true,
                question: {
                  select: {
                    id: true,
                    slug: true,
                    questionText: true,
                    difficulty: true,
                    topic: true,
                    marks: true,
                    negativeMarks: true,
                    options: {
                      orderBy: { displayOrder: "asc" },
                      select: {
                        id: true,
                        optionText: true,
                        displayOrder: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        answers: {
          select: {
            questionId: true,
            selectedOptionId: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!attempt) {
      throw new AppError(404, "ATTEMPT_NOT_FOUND", "Attempt not found.");
    }

    if (!verifyAttemptToken(rawToken, attempt.attemptTokenHash)) {
      throw new AppError(
        403,
        "ATTEMPT_UNAUTHORIZED",
        "Invalid or missing attempt token."
      );
    }

    const now = new Date();
    if (
      attempt.status !== "in_progress" ||
      now.getTime() > attempt.expiresAt.getTime() + GRACE_WINDOW_MS
    ) {
      return this.finalizeAttempt(attemptId, rawToken, "auto");
    }

    const savedAnswers: Record<string, string | null> = {};
    for (const ans of attempt.answers) {
      savedAnswers[ans.questionId] = ans.selectedOptionId;
    }

    const questions: AttemptQuestionPublic[] = attempt.quiz.quizQuestions.map(
      (qq) => {
        const effectiveMarks = qq.marksOverride ?? qq.question.marks;
        const effectiveNeg =
          qq.negativeMarksOverride ?? qq.question.negativeMarks;
        return {
          questionId: qq.question.id,
          displayOrder: qq.displayOrder,
          slug: qq.question.slug,
          questionText: qq.question.questionText,
          difficulty: qq.question.difficulty,
          topic: qq.question.topic,
          marks: Number(effectiveMarks).toFixed(2),
          negativeMarks: Number(effectiveNeg).toFixed(2),
          options: qq.question.options.map((o) => ({
            id: o.id,
            optionText: o.optionText,
            displayOrder: o.displayOrder,
          })),
        };
      }
    );

    return {
      attemptId: attempt.id,
      status: attempt.status,
      startedAt: attempt.startedAt.toISOString(),
      expiresAt: attempt.expiresAt.toISOString(),
      serverNow: now.toISOString(),
      quiz: {
        id: attempt.quiz.id,
        title: attempt.quiz.title,
        slug: attempt.quiz.slug,
        description: attempt.quiz.description,
        instructions: attempt.quiz.instructions,
        durationMinutes: attempt.quiz.durationMinutes,
      },
      questions,
      savedAnswers,
    };
  },
  };
}

export const quizAttemptService = createQuizAttemptService();

interface AttemptWithRelations {
  id: string;
  quizId: string;
  startedAt: Date;
  expiresAt: Date;
  quiz: {
    id: string;
    slug: string;
    title: string;
    quizQuestions: Array<{
      displayOrder: number;
      marksOverride: unknown;
      negativeMarksOverride: unknown;
      question: {
        id: string;
        slug: string;
        questionText: string;
        explanation: string | null;
        difficulty: string;
        topic: string | null;
        marks: unknown;
        negativeMarks: unknown;
        options: Array<{
          id: string;
          optionText: string;
          isCorrect: boolean;
          displayOrder: number;
        }>;
      };
    }>;
  };
  answers: Array<{
    questionId: string;
    selectedOptionId: string | null;
    updatedAt: Date;
  }>;
}

function computeAttemptScoring(attempt: AttemptWithRelations) {
  const answerMap = new Map<string, string | null>();
  for (const ans of attempt.answers) {
    if (ans.updatedAt.getTime() <= attempt.expiresAt.getTime()) {
      answerMap.set(ans.questionId, ans.selectedOptionId);
    }
  }

  let scoreBp = 0;
  let maxScoreBp = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  const breakdown: AttemptQuestionResult[] = attempt.quiz.quizQuestions.map(
    (qq) => {
      const marksBp = toBasisPoints(qq.marksOverride ?? qq.question.marks);
      const negBp = toBasisPoints(
        qq.negativeMarksOverride ?? qq.question.negativeMarks
      );
      maxScoreBp += marksBp;

      const selectedOptionId = answerMap.get(qq.question.id) ?? null;
      const correctOption = qq.question.options.find((o) => o.isCorrect);
      const correctOptionId = correctOption?.id ?? null;

      let isCorrect = false;
      let awardedBp = 0;

      if (!selectedOptionId) {
        unattemptedCount += 1;
      } else if (selectedOptionId === correctOptionId) {
        isCorrect = true;
        awardedBp = marksBp;
        scoreBp += marksBp;
        correctCount += 1;
      } else {
        awardedBp = -negBp;
        scoreBp -= negBp;
        incorrectCount += 1;
      }

      return {
        questionId: qq.question.id,
        displayOrder: qq.displayOrder,
        slug: qq.question.slug,
        questionText: qq.question.questionText,
        difficulty: qq.question.difficulty,
        topic: qq.question.topic,
        marks: formatBasisPoints(marksBp),
        negativeMarks: formatBasisPoints(negBp),
        options: qq.question.options.map((o) => ({
          id: o.id,
          optionText: o.optionText,
          displayOrder: o.displayOrder,
        })),
        selectedOptionId,
        correctOptionId,
        isCorrect,
        marksAwarded: formatBasisPoints(awardedBp),
        explanation: qq.question.explanation,
      };
    }
  );

  return {
    score: formatBasisPoints(scoreBp),
    maxScore: formatBasisPoints(maxScoreBp),
    correctCount,
    incorrectCount,
    unattemptedCount,
    breakdown,
  };
}

function buildGradedResult(
  attempt: AttemptWithRelations,
  status: Exclude<AttemptStatus, "in_progress">,
  submittedAt: Date
): FinalizedAttemptResult {
  const computed = computeAttemptScoring(attempt);
  return {
    attemptId: attempt.id,
    quizId: attempt.quiz.id,
    quizSlug: attempt.quiz.slug,
    quizTitle: attempt.quiz.title,
    status,
    startedAt: attempt.startedAt.toISOString(),
    expiresAt: attempt.expiresAt.toISOString(),
    submittedAt: submittedAt.toISOString(),
    score: computed.score,
    maxScore: computed.maxScore,
    correctCount: computed.correctCount,
    incorrectCount: computed.incorrectCount,
    unattemptedCount: computed.unattemptedCount,
    totalQuestions: attempt.quiz.quizQuestions.length,
    breakdown: computed.breakdown,
  };
}

export type QuizAttemptService = typeof quizAttemptService;
