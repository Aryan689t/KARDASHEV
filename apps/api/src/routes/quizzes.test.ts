import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { describe, it } from "node:test";
import {
  Prisma,
  type AttemptStatus,
  type ContentType,
  type PublishStatus,
  type QuestionDifficulty,
} from "@prisma/client";
import express from "express";
import request from "supertest";
import {
  createAuthenticateMiddleware,
  type AuthDependencies,
} from "../middleware/authenticate";
import { AppError, errorHandler } from "../middleware/errorHandler";
import { notFoundHandler } from "../middleware/notFoundHandler";
import {
  createQuizAttemptService,
  hashAttemptToken,
} from "../services/quiz-attempt.service";
import type {
  CreateQuizInput,
  ListAdminQuizzesOptions,
  ListPublicQuizzesOptions,
  QuizService,
  UpdateQuizInput,
} from "../services/quiz.service";
import { createQuizRouter } from "./quiz.routes";

interface MemQuestion {
  id: string;
  slug: string;
  questionText: string;
  explanation: string | null;
  difficulty: QuestionDifficulty;
  topic: string | null;
  marks: Prisma.Decimal;
  negativeMarks: Prisma.Decimal;
  status: PublishStatus;
  options: Array<{
    id: string;
    optionText: string;
    isCorrect: boolean;
    displayOrder: number;
  }>;
}

interface MemQuiz {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  instructions: string | null;
  durationMinutes: number | null;
  status: PublishStatus;
  createdBy: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  categoryIds: string[];
  quizQuestions: Array<{
    questionId: string;
    displayOrder: number;
    marksOverride: Prisma.Decimal | null;
    negativeMarksOverride: Prisma.Decimal | null;
  }>;
}

interface MemAttempt {
  id: string;
  quizId: string;
  attemptTokenHash: string;
  status: AttemptStatus;
  startedAt: Date;
  expiresAt: Date;
  submittedAt: Date | null;
  score: Prisma.Decimal | null;
  correctCount: number | null;
  incorrectCount: number | null;
  unattemptedCount: number | null;
}

interface MemAnswer {
  id: string;
  attemptId: string;
  questionId: string;
  selectedOptionId: string | null;
  updatedAt: Date;
}

function createInMemoryQuizzesApp() {
  const categories = [
    {
      id: "11111111-1111-4111-8111-111111111111",
      name: "GS Prelims Mock Tests",
      slug: "gs-prelims-mock-tests",
      contentType: "quiz" as ContentType,
      isActive: true,
    },
  ];

  const questions: MemQuestion[] = [
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
      slug: "q-polity-1",
      questionText: "Polity Question 1",
      explanation: "Polity Explanation 1",
      difficulty: "foundation",
      topic: "Polity",
      marks: new Prisma.Decimal(2),
      negativeMarks: new Prisma.Decimal(0.66),
      status: "published",
      options: [
        { id: "10000000-0000-4000-8000-000000000001", optionText: "Opt A", isCorrect: true, displayOrder: 1 },
        { id: "10000000-0000-4000-8000-000000000002", optionText: "Opt B", isCorrect: false, displayOrder: 2 },
        { id: "10000000-0000-4000-8000-000000000003", optionText: "Opt C", isCorrect: false, displayOrder: 3 },
        { id: "10000000-0000-4000-8000-000000000004", optionText: "Opt D", isCorrect: false, displayOrder: 4 },
      ],
    },
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2",
      slug: "q-geo-2",
      questionText: "Geography Question 2",
      explanation: "Geography Explanation 2",
      difficulty: "moderate",
      topic: "Geography",
      marks: new Prisma.Decimal(1),
      negativeMarks: new Prisma.Decimal(0.33),
      status: "published",
      options: [
        { id: "20000000-0000-4000-8000-000000000001", optionText: "Opt A", isCorrect: false, displayOrder: 1 },
        { id: "20000000-0000-4000-8000-000000000002", optionText: "Opt B", isCorrect: true, displayOrder: 2 },
        { id: "20000000-0000-4000-8000-000000000003", optionText: "Opt C", isCorrect: false, displayOrder: 3 },
        { id: "20000000-0000-4000-8000-000000000004", optionText: "Opt D", isCorrect: false, displayOrder: 4 },
      ],
    },
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3",
      slug: "q-econ-3",
      questionText: "Economy Question 3",
      explanation: "Economy Explanation 3",
      difficulty: "advanced",
      topic: "Economy",
      marks: new Prisma.Decimal(2),
      negativeMarks: new Prisma.Decimal(0.66),
      status: "published",
      options: [
        { id: "30000000-0000-4000-8000-000000000001", optionText: "Opt A", isCorrect: false, displayOrder: 1 },
        { id: "30000000-0000-4000-8000-000000000002", optionText: "Opt B", isCorrect: false, displayOrder: 2 },
        { id: "30000000-0000-4000-8000-000000000003", optionText: "Opt C", isCorrect: true, displayOrder: 3 },
        { id: "30000000-0000-4000-8000-000000000004", optionText: "Opt D", isCorrect: false, displayOrder: 4 },
      ],
    },
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4",
      slug: "q-draft-4",
      questionText: "Draft Question 4",
      explanation: null,
      difficulty: "moderate",
      topic: "History",
      marks: new Prisma.Decimal(2),
      negativeMarks: new Prisma.Decimal(0.66),
      status: "draft",
      options: [
        { id: "40000000-0000-4000-8000-000000000001", optionText: "Opt A", isCorrect: true, displayOrder: 1 },
        { id: "40000000-0000-4000-8000-000000000002", optionText: "Opt B", isCorrect: false, displayOrder: 2 },
        { id: "40000000-0000-4000-8000-000000000003", optionText: "Opt C", isCorrect: false, displayOrder: 3 },
        { id: "40000000-0000-4000-8000-000000000004", optionText: "Opt D", isCorrect: false, displayOrder: 4 },
      ],
    },
  ];

  const quizzes: MemQuiz[] = [];
  const attempts: MemAttempt[] = [];
  const answers: MemAnswer[] = [];

  const hydrateQuizAdmin = (q: MemQuiz) => ({
    id: q.id,
    title: q.title,
    slug: q.slug,
    description: q.description,
    instructions: q.instructions,
    durationMinutes: q.durationMinutes,
    status: q.status,
    createdBy: q.createdBy,
    publishedAt: q.publishedAt,
    deletedAt: null,
    deletedBy: null,
    createdAt: q.createdAt,
    updatedAt: q.updatedAt,
    creator: { id: q.createdBy, fullName: "Satender Sir" },
    categories: q.categoryIds
      .map((cid) => categories.find((c) => c.id === cid))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => ({ quizId: q.id, categoryId: c.id, category: c })),
    quizQuestions: q.quizQuestions.map((qq) => {
      const question = questions.find((item) => item.id === qq.questionId)!;
      return {
        quizId: q.id,
        questionId: qq.questionId,
        displayOrder: qq.displayOrder,
        marksOverride: qq.marksOverride,
        negativeMarksOverride: qq.negativeMarksOverride,
        question: {
          id: question.id,
          slug: question.slug,
          questionText: question.questionText,
          difficulty: question.difficulty,
          topic: question.topic,
          marks: question.marks,
          negativeMarks: question.negativeMarks,
          status: question.status,
        },
      };
    }),
    _count: {
      attempts: attempts.filter((a) => a.quizId === q.id).length,
    },
  });

  const service: QuizService = {
    async listPublishedQuizzes(options: ListPublicQuizzesOptions) {
      const filtered = quizzes.filter((q) => {
        if (q.status !== "published") return false;
        if (
          options.category &&
          !q.categoryIds.some(
            (cid) =>
              categories.find((c) => c.id === cid && c.isActive)?.slug ===
              options.category
          )
        ) {
          return false;
        }
        if (options.q) {
          const needle = options.q.toLowerCase();
          return (
            q.title.toLowerCase().includes(needle) ||
            (q.description ?? "").toLowerCase().includes(needle)
          );
        }
        return true;
      });
      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      return {
        items: filtered.slice(start, start + options.limit).map((q) => ({
          id: q.id,
          title: q.title,
          slug: q.slug,
          description: q.description,
          durationMinutes: q.durationMinutes,
          publishedAt: q.publishedAt,
          categories: q.categoryIds
            .map((cid) => categories.find((c) => c.id === cid && c.isActive))
            .filter((c): c is NonNullable<typeof c> => Boolean(c))
            .map((c) => ({ category: { id: c.id, name: c.name, slug: c.slug } })),
          questionCount: q.quizQuestions.length,
        })),
        pagination: {
          page: options.page,
          limit: options.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / options.limit)),
        },
      };
    },

    async getPublishedQuizBySlug(slug: string) {
      const q = quizzes.find(
        (item) => item.slug === slug && item.status === "published"
      );
      if (!q) {
        throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
      }
      return {
        id: q.id,
        title: q.title,
        slug: q.slug,
        description: q.description,
        instructions: q.instructions,
        durationMinutes: q.durationMinutes,
        publishedAt: q.publishedAt,
        creator: { id: q.createdBy, fullName: "Satender Sir" },
        categories: q.categoryIds
          .map((cid) => categories.find((c) => c.id === cid && c.isActive))
          .filter((c): c is NonNullable<typeof c> => Boolean(c))
          .map((c) => ({ category: { id: c.id, name: c.name, slug: c.slug } })),
        questionCount: q.quizQuestions.length,
      };
    },

    async listAdminQuizzes(options: ListAdminQuizzesOptions) {
      const filtered = quizzes.filter((q) => {
        if (options.status && q.status !== options.status) return false;
        if (
          options.categoryId &&
          !q.categoryIds.includes(options.categoryId)
        ) {
          return false;
        }
        return true;
      });
      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      return {
        items: filtered.slice(start, start + options.limit).map(hydrateQuizAdmin),
        pagination: {
          page: options.page,
          limit: options.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / options.limit)),
        },
      };
    },

    async getAdminQuizById(id: string) {
      const found = quizzes.find((q) => q.id === id);
      if (!found) {
        throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
      }
      return hydrateQuizAdmin(found);
    },

    async createQuiz(input: CreateQuizInput, createdBy: string) {
      if (quizzes.some((q) => q.slug === input.slug)) {
        throw new AppError(
          409,
          "CONFLICT",
          "A mock test with this slug already exists."
        );
      }
      for (const qInput of input.questions) {
        const found = questions.find(
          (q) => q.id === qInput.questionId && q.status === "published"
        );
        if (!found) {
          throw new AppError(
            400,
            "INVALID_QUESTIONS",
            "All selected questions must exist and have status 'published'."
          );
        }
      }
      const now = new Date();
      const created: MemQuiz = {
        id: randomUUID(),
        title: input.title,
        slug: input.slug,
        description: input.description ?? null,
        instructions: input.instructions ?? null,
        durationMinutes: input.durationMinutes ?? null,
        status: "draft",
        createdBy,
        publishedAt: null,
        createdAt: now,
        updatedAt: now,
        categoryIds: [...new Set(input.categoryIds)],
        quizQuestions: input.questions.map((q, idx) => ({
          questionId: q.questionId,
          displayOrder: idx + 1,
          marksOverride:
            q.marksOverride !== null && q.marksOverride !== undefined
              ? new Prisma.Decimal(q.marksOverride)
              : null,
          negativeMarksOverride:
            q.negativeMarksOverride !== null &&
            q.negativeMarksOverride !== undefined
              ? new Prisma.Decimal(q.negativeMarksOverride)
              : null,
        })),
      };
      quizzes.push(created);
      return hydrateQuizAdmin(created);
    },

    async updateQuiz(id: string, input: UpdateQuizInput) {
      const existing = quizzes.find((q) => q.id === id);
      if (!existing) {
        throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
      }
      if (input.questions !== undefined) {
        for (const qInput of input.questions) {
          const found = questions.find(
            (q) => q.id === qInput.questionId && q.status === "published"
          );
          if (!found) {
            throw new AppError(
              400,
              "INVALID_QUESTIONS",
              "All selected questions must exist and have status 'published'."
            );
          }
        }
        existing.quizQuestions = input.questions.map((q, idx) => ({
          questionId: q.questionId,
          displayOrder: idx + 1,
          marksOverride:
            q.marksOverride !== null && q.marksOverride !== undefined
              ? new Prisma.Decimal(q.marksOverride)
              : null,
          negativeMarksOverride:
            q.negativeMarksOverride !== null &&
            q.negativeMarksOverride !== undefined
              ? new Prisma.Decimal(q.negativeMarksOverride)
              : null,
        }));
      }
      if (input.title !== undefined) existing.title = input.title;
      if (input.slug !== undefined) existing.slug = input.slug;
      if (input.description !== undefined) {
        existing.description = input.description;
      }
      if (input.instructions !== undefined) {
        existing.instructions = input.instructions;
      }
      if (input.durationMinutes !== undefined) {
        existing.durationMinutes = input.durationMinutes;
      }
      if (input.categoryIds !== undefined) {
        existing.categoryIds = [...new Set(input.categoryIds)];
      }
      existing.updatedAt = new Date();
      return hydrateQuizAdmin(existing);
    },

    async publishQuiz(id: string) {
      const existing = quizzes.find((q) => q.id === id);
      if (!existing) {
        throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
      }
      if (!existing.durationMinutes || existing.durationMinutes < 1) {
        throw new AppError(
          400,
          "PUBLISH_VALIDATION_FAILED",
          "A valid duration is required before publishing."
        );
      }
      if (existing.categoryIds.length === 0) {
        throw new AppError(
          400,
          "PUBLISH_VALIDATION_FAILED",
          "Assign at least one quiz category before publishing."
        );
      }
      if (existing.quizQuestions.length === 0) {
        throw new AppError(
          400,
          "PUBLISH_VALIDATION_FAILED",
          "Add at least one published question before publishing."
        );
      }
      existing.status = "published";
      existing.publishedAt = existing.publishedAt ?? new Date();
      return hydrateQuizAdmin(existing);
    },

    async unpublishQuiz(id: string) {
      const existing = quizzes.find((q) => q.id === id);
      if (!existing) {
        throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
      }
      existing.status = "draft";
      return hydrateQuizAdmin(existing);
    },

    async deleteQuiz(id: string) {
      const idx = quizzes.findIndex((q) => q.id === id);
      if (idx === -1) {
        throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
      }
      if (attempts.some((a) => a.quizId === id)) {
        throw new AppError(
          409,
          "QUIZ_HAS_ATTEMPTS",
          "Cannot delete a mock test that has recorded student attempts."
        );
      }
      quizzes.splice(idx, 1);
    },
  };

  // In-memory Prisma mock passed to the real createQuizAttemptService
  const dbMock = {
    quiz: {
      async findFirst(args: { where: { slug: string; status: PublishStatus } }) {
        const q = quizzes.find(
          (item) =>
            item.slug === args.where.slug && item.status === args.where.status
        );
        if (!q) return null;
        return {
          ...q,
          quizQuestions: q.quizQuestions.map((qq) => ({
            ...qq,
            question: questions.find((item) => item.id === qq.questionId)!,
          })),
        };
      },
    },
    quizQuestion: {
      async findUnique(args: {
        where: { quizId_questionId: { quizId: string; questionId: string } };
      }) {
        const q = quizzes.find(
          (item) => item.id === args.where.quizId_questionId.quizId
        );
        const qq = q?.quizQuestions.find(
          (item) =>
            item.questionId === args.where.quizId_questionId.questionId
        );
        if (!qq) return null;
        return {
          ...qq,
          question: questions.find((item) => item.id === qq.questionId)!,
        };
      },
    },
    quizAttempt: {
      async create(args: {
        data: {
          quizId: string;
          attemptTokenHash: string;
          status: AttemptStatus;
          startedAt: Date;
          expiresAt: Date;
        };
      }) {
        const created: MemAttempt = {
          id: randomUUID(),
          ...args.data,
          submittedAt: null,
          score: null,
          correctCount: null,
          incorrectCount: null,
          unattemptedCount: null,
        };
        attempts.push(created);
        return created;
      },
      async findUnique(args: { where: { id: string } }) {
        const attempt = attempts.find((a) => a.id === args.where.id);
        if (!attempt) return null;
        const quiz = quizzes.find((q) => q.id === attempt.quizId)!;
        return {
          ...attempt,
          quiz: {
            ...quiz,
            quizQuestions: quiz.quizQuestions.map((qq) => ({
              ...qq,
              question: questions.find((item) => item.id === qq.questionId)!,
            })),
          },
          answers: answers.filter((ans) => ans.attemptId === attempt.id),
        };
      },
      async updateMany(args: {
        where: { id: string; status: AttemptStatus };
        data: Partial<MemAttempt>;
      }) {
        const attempt = attempts.find(
          (a) => a.id === args.where.id && a.status === args.where.status
        );
        if (!attempt) return { count: 0 };
        Object.assign(attempt, args.data);
        return { count: 1 };
      },
    },
    quizAnswer: {
      async upsert(args: {
        where: {
          attemptId_questionId: { attemptId: string; questionId: string };
        };
        create: {
          attemptId: string;
          questionId: string;
          selectedOptionId: string | null;
        };
        update: { selectedOptionId: string | null };
      }) {
        const existing = answers.find(
          (a) =>
            a.attemptId === args.where.attemptId_questionId.attemptId &&
            a.questionId === args.where.attemptId_questionId.questionId
        );
        if (existing) {
          existing.selectedOptionId = args.update.selectedOptionId;
          existing.updatedAt = new Date();
          return existing;
        }
        const created: MemAnswer = {
          id: randomUUID(),
          attemptId: args.create.attemptId,
          questionId: args.create.questionId,
          selectedOptionId: args.create.selectedOptionId,
          updatedAt: new Date(),
        };
        answers.push(created);
        return created;
      },
    },
    async $transaction<T>(fn: (tx: unknown) => Promise<T>) {
      return fn(dbMock);
    },
  };

  const attemptService = createQuizAttemptService(
    dbMock as unknown as Parameters<typeof createQuizAttemptService>[0]
  );

  const authDeps: AuthDependencies = {
    async verifyToken(token) {
      if (token === "educator-token") {
        return {
          id: "11111111-1111-4111-8111-111111111111",
          email: "educator@kardashev.test",
        };
      }
      if (token === "inactive-token") {
        return {
          id: "33333333-3333-4333-8333-333333333333",
          email: "inactive@kardashev.test",
        };
      }
      return null;
    },
    async findProfile(userId: string) {
      if (userId === "11111111-1111-4111-8111-111111111111") {
        return {
          id: userId,
          fullName: "Satender Sir",
          role: "educator",
          isActive: true,
        };
      }
      if (userId === "33333333-3333-4333-8333-333333333333") {
        return {
          id: userId,
          fullName: "Inactive User",
          role: "educator",
          isActive: false,
        };
      }
      return null;
    },
  };

  const app = express();
  app.use(express.json());
  app.use(
    "/api/v1/quizzes",
    createQuizRouter(
      service,
      createAuthenticateMiddleware(authDeps),
      attemptService
    )
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return {
    app,
    quizCatId: categories[0].id,
    questions,
    attempts,
  };
}

describe("Timed Mock Test Engine API", () => {
  it("enforces admin auth/RBAC, publish validation, and blocks unpublished questions", async () => {
    const { app, quizCatId, questions } = createInMemoryQuizzesApp();

    const unauth = await request(app).get("/api/v1/quizzes/admin");
    assert.equal(unauth.status, 401);

    const inactive = await request(app)
      .post("/api/v1/quizzes")
      .set("Authorization", "Bearer inactive-token")
      .send({});
    assert.equal(inactive.status, 403);

    // Reject unpublished draft question
    const draftQ = await request(app)
      .post("/api/v1/quizzes")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Prelims Full Test 1",
        slug: "prelims-full-test-1",
        durationMinutes: 60,
        categoryIds: [quizCatId],
        questions: [{ questionId: questions[3].id }],
      });
    assert.equal(draftQ.status, 400);

    // Create draft with valid published questions
    const created = await request(app)
      .post("/api/v1/quizzes")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Prelims Full Test 1",
        slug: "prelims-full-test-1",
        durationMinutes: 60,
        categoryIds: [],
        questions: [],
      });
    assert.equal(created.status, 201);
    const quizId = created.body.data.id as string;

    // Publish without category or questions rejected
    const pubFail = await request(app)
      .patch(`/api/v1/quizzes/${quizId}/publish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(pubFail.status, 400);

    // Assign category + 3 questions (with override on Q2) and publish
    await request(app)
      .patch(`/api/v1/quizzes/${quizId}`)
      .set("Authorization", "Bearer educator-token")
      .send({
        categoryIds: [quizCatId],
        questions: [
          { questionId: questions[0].id },
          {
            questionId: questions[1].id,
            marksOverride: 2,
            negativeMarksOverride: 0.66,
          },
          { questionId: questions[2].id },
        ],
      });

    const pubOk = await request(app)
      .patch(`/api/v1/quizzes/${quizId}/publish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(pubOk.status, 200);
    assert.equal(pubOk.body.data.status, "published");
  });

  it("handles attempt tokens, answer leakage prevention, autosave, refresh recovery, decimal scoring, and concurrent submit protection", async () => {
    const { app, quizCatId, questions, attempts } = createInMemoryQuizzesApp();

    const createRes = await request(app)
      .post("/api/v1/quizzes")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "GS Mock Test",
        slug: "gs-mock-test",
        instructions: "Read carefully.",
        durationMinutes: 30,
        categoryIds: [quizCatId],
        questions: [
          { questionId: questions[0].id }, // marks: 2, neg: 0.66
          {
            questionId: questions[1].id,
            marksOverride: 2,
            negativeMarksOverride: 0.66,
          },
          { questionId: questions[2].id }, // unattempted
        ],
      });
    const quizId = createRes.body.data.id as string;
    await request(app)
      .patch(`/api/v1/quizzes/${quizId}/publish`)
      .set("Authorization", "Bearer educator-token");

    // Public quiz detail hides questions & answers
    const detailRes = await request(app).get("/api/v1/quizzes/gs-mock-test");
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.questionCount, 3);
    assert.equal("questions" in detailRes.body.data, false);

    // Start attempt
    const startRes = await request(app).post(
      "/api/v1/quizzes/gs-mock-test/attempts"
    );
    assert.equal(startRes.status, 201);
    const { attemptId, attemptToken, questions: attemptQs } = startRes.body.data;
    assert.ok(attemptToken);
    assert.equal(attemptQs.length, 3);

    // Stored token must be hashed, never raw
    assert.equal(attempts[0].attemptTokenHash, hashAttemptToken(attemptToken));
    assert.notEqual(attempts[0].attemptTokenHash, attemptToken);
    assert.equal("attemptTokenHash" in startRes.body.data, false);

    // Public attempt payload NEVER leaks isCorrect or explanation
    for (const q of attemptQs) {
      assert.equal("explanation" in q, false);
      for (const opt of q.options) {
        assert.equal("isCorrect" in opt, false);
      }
    }

    // Wrong/missing token rejected (403)
    const unauthAttempt = await request(app).get(
      `/api/v1/quizzes/attempts/${attemptId}`
    );
    assert.equal(unauthAttempt.status, 403);

    // Save Q1 = Correct (Opt A), Q2 = Incorrect (Opt A; Opt B is correct), leave Q3 unattempted
    const save1 = await request(app)
      .put(`/api/v1/quizzes/attempts/${attemptId}/answers`)
      .set("X-Attempt-Token", attemptToken)
      .send({
        questionId: questions[0].id,
        selectedOptionId: questions[0].options[0].id,
      });
    assert.equal(save1.status, 200);

    const save2 = await request(app)
      .put(`/api/v1/quizzes/attempts/${attemptId}/answers`)
      .set("X-Attempt-Token", attemptToken)
      .send({
        questionId: questions[1].id,
        selectedOptionId: questions[1].options[0].id,
      });
    assert.equal(save2.status, 200);

    // Refresh recovery returns saved answers without leaking explanations
    const recoverRes = await request(app)
      .get(`/api/v1/quizzes/attempts/${attemptId}`)
      .set("X-Attempt-Token", attemptToken);
    assert.equal(recoverRes.status, 200);
    assert.equal(recoverRes.body.data.status, "in_progress");
    assert.equal(
      recoverRes.body.data.savedAnswers[questions[0].id],
      questions[0].options[0].id
    );

    // Concurrent duplicate submission: exactly one succeeds (200), one fails (409)
    const [sub1, sub2] = await Promise.all([
      request(app)
        .post(`/api/v1/quizzes/attempts/${attemptId}/submit`)
        .set("X-Attempt-Token", attemptToken),
      request(app)
        .post(`/api/v1/quizzes/attempts/${attemptId}/submit`)
        .set("X-Attempt-Token", attemptToken),
    ]);
    const statuses = [sub1.status, sub2.status].sort();
    assert.deepEqual(statuses, [200, 409]);

    const successSub = sub1.status === 200 ? sub1 : sub2;
    assert.equal(successSub.body.data.status, "submitted");
    assert.equal(successSub.body.data.correctCount, 1);
    assert.equal(successSub.body.data.incorrectCount, 1);
    assert.equal(successSub.body.data.unattemptedCount, 1);
    // Exact integer-based decimal arithmetic: 2.00 - 0.66 = 1.34
    assert.equal(successSub.body.data.score, "1.34");
    assert.equal(successSub.body.data.maxScore, "6.00");
    assert.equal(
      successSub.body.data.breakdown[0].explanation,
      "Polity Explanation 1"
    );

    // Answer save after submission rejected
    const lateSave = await request(app)
      .put(`/api/v1/quizzes/attempts/${attemptId}/answers`)
      .set("X-Attempt-Token", attemptToken)
      .send({
        questionId: questions[2].id,
        selectedOptionId: questions[2].options[2].id,
      });
    assert.equal(lateSave.status, 409);
  });

  it("rejects answer edits after expiresAt and honors 10s grace window vs expired status", async () => {
    const { app, quizCatId, questions, attempts } = createInMemoryQuizzesApp();

    const createRes = await request(app)
      .post("/api/v1/quizzes")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Timed Expiry Test",
        slug: "timed-expiry-test",
        durationMinutes: 10,
        categoryIds: [quizCatId],
        questions: [{ questionId: questions[0].id }],
      });
    const quizId = createRes.body.data.id as string;
    await request(app)
      .patch(`/api/v1/quizzes/${quizId}/publish`)
      .set("Authorization", "Bearer educator-token");

    // Case 1: within 10s grace window
    const start1 = await request(app).post(
      "/api/v1/quizzes/timed-expiry-test/attempts"
    );
    const attempt1 = attempts.find((a) => a.id === start1.body.data.attemptId)!;
    attempt1.expiresAt = new Date(Date.now() - 3_000); // 3s past expiry

    const saveAfterExpiry = await request(app)
      .put(`/api/v1/quizzes/attempts/${attempt1.id}/answers`)
      .set("X-Attempt-Token", start1.body.data.attemptToken)
      .send({
        questionId: questions[0].id,
        selectedOptionId: questions[0].options[0].id,
      });
    assert.equal(saveAfterExpiry.status, 409);
    assert.equal(saveAfterExpiry.body.error.code, "ATTEMPT_EXPIRED");

    const submitInGrace = await request(app)
      .post(`/api/v1/quizzes/attempts/${attempt1.id}/submit`)
      .set("X-Attempt-Token", start1.body.data.attemptToken);
    assert.equal(submitInGrace.status, 200);
    assert.equal(submitInGrace.body.data.status, "submitted");

    // Case 2: past 10s grace window -> auto-finalized as expired
    const start2 = await request(app).post(
      "/api/v1/quizzes/timed-expiry-test/attempts"
    );
    const attempt2 = attempts.find((a) => a.id === start2.body.data.attemptId)!;
    attempt2.expiresAt = new Date(Date.now() - 20_000); // 20s past expiry

    const recoverExpired = await request(app)
      .get(`/api/v1/quizzes/attempts/${attempt2.id}`)
      .set("X-Attempt-Token", start2.body.data.attemptToken);
    assert.equal(recoverExpired.status, 200);
    assert.equal(recoverExpired.body.data.status, "expired");
    assert.equal(recoverExpired.body.data.unattemptedCount, 1);
  });

  it("supports repeat attempts with isolated tokens and preserves historical attempt scores and answers", async () => {
    const { app, quizCatId, questions, attempts } = createInMemoryQuizzesApp();

    const createRes = await request(app)
      .post("/api/v1/quizzes")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Reattempt Test",
        slug: "reattempt-test",
        durationMinutes: 15,
        categoryIds: [quizCatId],
        questions: [{ questionId: questions[0].id }], // marks: 2, neg: 0.66
      });
    const quizId = createRes.body.data.id as string;
    await request(app)
      .patch(`/api/v1/quizzes/${quizId}/publish`)
      .set("Authorization", "Bearer educator-token");

    // Attempt 1: answer incorrectly (-0.66) and submit
    const start1 = await request(app).post(
      "/api/v1/quizzes/reattempt-test/attempts"
    );
    assert.equal(start1.status, 201);
    const { attemptId: id1, attemptToken: token1 } = start1.body.data;

    await request(app)
      .put(`/api/v1/quizzes/attempts/${id1}/answers`)
      .set("X-Attempt-Token", token1)
      .send({
        questionId: questions[0].id,
        selectedOptionId: questions[0].options[1].id, // wrong
      });

    const sub1 = await request(app)
      .post(`/api/v1/quizzes/attempts/${id1}/submit`)
      .set("X-Attempt-Token", token1);
    assert.equal(sub1.status, 200);
    assert.equal(sub1.body.data.score, "-0.66");

    // Attempt 2: start a fresh attempt, answer correctly (+2.00) and submit
    const start2 = await request(app).post(
      "/api/v1/quizzes/reattempt-test/attempts"
    );
    assert.equal(start2.status, 201);
    const { attemptId: id2, attemptToken: token2 } = start2.body.data;
    assert.notEqual(id1, id2);
    assert.notEqual(token1, token2);
    assert.equal(attempts.length, 2);

    // Cross-token isolation: token1 cannot access attempt2 and token2 cannot access attempt1
    const cross1 = await request(app)
      .get(`/api/v1/quizzes/attempts/${id2}`)
      .set("X-Attempt-Token", token1);
    assert.equal(cross1.status, 403);

    const cross2 = await request(app)
      .get(`/api/v1/quizzes/attempts/${id1}`)
      .set("X-Attempt-Token", token2);
    assert.equal(cross2.status, 403);

    await request(app)
      .put(`/api/v1/quizzes/attempts/${id2}/answers`)
      .set("X-Attempt-Token", token2)
      .send({
        questionId: questions[0].id,
        selectedOptionId: questions[0].options[0].id, // correct
      });

    const sub2 = await request(app)
      .post(`/api/v1/quizzes/attempts/${id2}/submit`)
      .set("X-Attempt-Token", token2);
    assert.equal(sub2.status, 200);
    assert.equal(sub2.body.data.score, "2.00");

    // Attempt 1's historical result and answer remain preserved in DB
    const prev1 = await request(app)
      .get(`/api/v1/quizzes/attempts/${id1}`)
      .set("X-Attempt-Token", token1);
    assert.equal(prev1.status, 200);
    assert.equal(prev1.body.data.status, "submitted");
    assert.equal(prev1.body.data.score, "-0.66");
    assert.equal(prev1.body.data.incorrectCount, 1);
  });
});
