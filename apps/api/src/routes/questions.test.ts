import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { describe, it } from "node:test";
import {
  Prisma,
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
import type {
  CreateQuestionInput,
  ListAdminQuestionsOptions,
  ListPublicQuestionsOptions,
  QuestionService,
  UpdateQuestionInput,
} from "../services/question.service";
import { createQuestionRouter } from "./question.routes";

interface StoredOption {
  id: string;
  optionText: string;
  isCorrect: boolean;
  displayOrder: number;
}

interface StoredQuestion {
  id: string;
  quizId: string | null;
  slug: string;
  questionText: string;
  explanation: string | null;
  difficulty: QuestionDifficulty;
  topic: string | null;
  marks: Prisma.Decimal;
  negativeMarks: Prisma.Decimal;
  displayOrder: number | null;
  status: PublishStatus;
  createdBy: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  categoryIds: string[];
  options: StoredOption[];
  quizQuestionCount: number;
}

function createInMemoryQuestionsApp() {
  const categories = [
    {
      id: "11111111-aaaa-4111-8111-111111111111",
      name: "Indian Polity",
      slug: "indian-polity",
      contentType: "question" as ContentType,
      isActive: true,
    },
    {
      id: "22222222-bbbb-4222-8222-222222222222",
      name: "Current Affairs",
      slug: "current-affairs",
      contentType: "article" as ContentType,
      isActive: true,
    },
  ];

  const questions: StoredQuestion[] = [
    {
      id: "99999999-9999-4999-8999-999999999999",
      quizId: "88888888-8888-4888-8888-888888888888",
      slug: "existing-quiz-question",
      questionText: "Existing question linked to a quiz",
      explanation: "Existing explanation",
      difficulty: "moderate",
      topic: "Polity",
      marks: new Prisma.Decimal(2),
      negativeMarks: new Prisma.Decimal(0.66),
      displayOrder: 1,
      status: "draft",
      createdBy: "11111111-1111-4111-8111-111111111111",
      publishedAt: null,
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
      categoryIds: [categories[0].id],
      options: [
        { id: randomUUID(), optionText: "A", isCorrect: true, displayOrder: 1 },
        { id: randomUUID(), optionText: "B", isCorrect: false, displayOrder: 2 },
        { id: randomUUID(), optionText: "C", isCorrect: false, displayOrder: 3 },
        { id: randomUUID(), optionText: "D", isCorrect: false, displayOrder: 4 },
      ],
      quizQuestionCount: 1,
    },
  ];

  const toPublic = (q: StoredQuestion) => ({
    id: q.id,
    slug: q.slug,
    questionText: q.questionText,
    difficulty: q.difficulty,
    topic: q.topic,
    marks: q.marks,
    negativeMarks: q.negativeMarks,
    publishedAt: q.publishedAt,
    categories: q.categoryIds
      .map((cid) => categories.find((c) => c.id === cid && c.isActive))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => ({ category: { id: c.id, name: c.name, slug: c.slug } })),
    options: q.options.map((o) => ({
      id: o.id,
      optionText: o.optionText,
      displayOrder: o.displayOrder,
    })),
  });

  const toAdmin = (q: StoredQuestion) => ({
    id: q.id,
    quizId: q.quizId,
    slug: q.slug,
    questionText: q.questionText,
    explanation: q.explanation,
    difficulty: q.difficulty,
    topic: q.topic,
    marks: q.marks,
    negativeMarks: q.negativeMarks,
    displayOrder: q.displayOrder,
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
      .map((c) => ({ questionId: q.id, categoryId: c.id, category: c })),
    options: q.options,
  });

  const service: QuestionService = {
    async listPublishedQuestions(options: ListPublicQuestionsOptions) {
      let filtered = questions.filter((q) => q.status === "published");
      if (options.difficulty) {
        filtered = filtered.filter((q) => q.difficulty === options.difficulty);
      }
      if (options.category) {
        filtered = filtered.filter((q) =>
          q.categoryIds.some(
            (cid) =>
              categories.find((c) => c.id === cid && c.isActive)?.slug ===
              options.category
          )
        );
      }
      if (options.q) {
        const needle = options.q.toLowerCase();
        filtered = filtered.filter(
          (q) =>
            q.questionText.toLowerCase().includes(needle) ||
            (q.topic ?? "").toLowerCase().includes(needle)
        );
      }
      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      return {
        items: filtered.slice(start, start + options.limit).map(toPublic),
        pagination: {
          page: options.page,
          limit: options.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / options.limit)),
        },
      };
    },

    async getPublishedQuestionBySlug(slug: string) {
      const found = questions.find(
        (q) => q.slug === slug && q.status === "published"
      );
      if (!found) {
        throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
      }
      return toPublic(found);
    },

    async checkPublicAnswer(slug: string, selectedOptionId: string) {
      const found = questions.find(
        (q) => q.slug === slug && q.status === "published"
      );
      if (!found) {
        throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
      }
      const selected = found.options.find((o) => o.id === selectedOptionId);
      if (!selected) {
        throw new AppError(
          400,
          "INVALID_OPTION",
          "Selected option does not belong to this question."
        );
      }
      const correctOption = found.options.find((o) => o.isCorrect);
      return {
        questionId: found.id,
        selectedOptionId,
        isCorrect: selected.isCorrect,
        correctOptionId: correctOption?.id ?? null,
        explanation: found.explanation,
      };
    },

    async listAdminQuestions(options: ListAdminQuestionsOptions) {
      let filtered = [...questions];
      if (options.status) {
        filtered = filtered.filter((q) => q.status === options.status);
      }
      if (options.difficulty) {
        filtered = filtered.filter((q) => q.difficulty === options.difficulty);
      }
      if (options.categoryId) {
        filtered = filtered.filter((q) =>
          q.categoryIds.includes(options.categoryId!)
        );
      }
      if (options.q) {
        const needle = options.q.toLowerCase();
        filtered = filtered.filter(
          (q) =>
            q.questionText.toLowerCase().includes(needle) ||
            (q.topic ?? "").toLowerCase().includes(needle)
        );
      }
      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      return {
        items: filtered.slice(start, start + options.limit).map(toAdmin),
        pagination: {
          page: options.page,
          limit: options.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / options.limit)),
        },
      };
    },

    async getAdminQuestionById(id: string) {
      const found = questions.find((q) => q.id === id);
      if (!found) {
        throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
      }
      return toAdmin(found);
    },

    async createQuestion(input: CreateQuestionInput, createdBy: string) {
      if (questions.some((q) => q.slug === input.slug)) {
        throw new AppError(
          409,
          "CONFLICT",
          "A question with this slug already exists."
        );
      }
      for (const cid of input.categoryIds) {
        const cat = categories.find(
          (c) => c.id === cid && c.contentType === "question"
        );
        if (!cat) {
          throw new AppError(
            400,
            "INVALID_CATEGORIES",
            "One or more categoryIds are invalid or do not belong to question categories."
          );
        }
      }
      const now = new Date();
      const created: StoredQuestion = {
        id: randomUUID(),
        quizId: null,
        slug: input.slug,
        questionText: input.questionText,
        explanation: input.explanation ?? null,
        difficulty: input.difficulty,
        topic: input.topic ?? null,
        marks: new Prisma.Decimal(input.marks),
        negativeMarks: new Prisma.Decimal(input.negativeMarks),
        displayOrder: null,
        status: "draft",
        createdBy,
        publishedAt: null,
        createdAt: now,
        updatedAt: now,
        categoryIds: [...new Set(input.categoryIds)],
        options: input.options.map((opt, idx) => ({
          id: randomUUID(),
          optionText: opt.optionText,
          isCorrect: opt.isCorrect,
          displayOrder: idx + 1,
        })),
        quizQuestionCount: 0,
      };
      questions.push(created);
      return toAdmin(created);
    },

    async updateQuestion(id: string, input: UpdateQuestionInput) {
      const existing = questions.find((q) => q.id === id);
      if (!existing) {
        throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
      }
      if (
        input.slug &&
        questions.some((q) => q.slug === input.slug && q.id !== id)
      ) {
        throw new AppError(
          409,
          "CONFLICT",
          "A question with this slug already exists."
        );
      }
      if (input.categoryIds !== undefined) {
        for (const cid of input.categoryIds) {
          const cat = categories.find(
            (c) => c.id === cid && c.contentType === "question"
          );
          if (!cat) {
            throw new AppError(
              400,
              "INVALID_CATEGORIES",
              "One or more categoryIds are invalid or do not belong to question categories."
            );
          }
        }
        existing.categoryIds = [...new Set(input.categoryIds)];
      }
      if (input.options !== undefined) {
        existing.options = input.options.map((opt, idx) => ({
          id: randomUUID(),
          optionText: opt.optionText,
          isCorrect: opt.isCorrect,
          displayOrder: idx + 1,
        }));
      }
      if (input.questionText !== undefined) {
        existing.questionText = input.questionText;
      }
      if (input.slug !== undefined) existing.slug = input.slug;
      if (input.explanation !== undefined) {
        existing.explanation = input.explanation;
      }
      if (input.difficulty !== undefined) {
        existing.difficulty = input.difficulty;
      }
      if (input.topic !== undefined) existing.topic = input.topic;
      if (input.marks !== undefined) {
        existing.marks = new Prisma.Decimal(input.marks);
      }
      if (input.negativeMarks !== undefined) {
        existing.negativeMarks = new Prisma.Decimal(input.negativeMarks);
      }
      existing.updatedAt = new Date();
      return toAdmin(existing);
    },

    async publishQuestion(id: string) {
      const existing = questions.find((q) => q.id === id);
      if (!existing) {
        throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
      }
      const validCats = existing.categoryIds.filter((cid) =>
        categories.some((c) => c.id === cid && c.contentType === "question")
      );
      if (validCats.length === 0) {
        throw new AppError(
          400,
          "PUBLISH_VALIDATION_FAILED",
          "Assign at least one question category before publishing."
        );
      }
      existing.status = "published";
      existing.publishedAt = existing.publishedAt ?? new Date();
      existing.updatedAt = new Date();
      return toAdmin(existing);
    },

    async unpublishQuestion(id: string) {
      const existing = questions.find((q) => q.id === id);
      if (!existing) {
        throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
      }
      existing.status = "draft";
      existing.updatedAt = new Date();
      return toAdmin(existing);
    },

    async deleteQuestion(id: string) {
      const idx = questions.findIndex((q) => q.id === id);
      if (idx === -1) {
        throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
      }
      const existing = questions[idx];
      if (existing.quizId || existing.quizQuestionCount > 0) {
        throw new AppError(
          409,
          "QUESTION_IN_USE",
          "Cannot delete a question that is assigned to a quiz. Remove it from quizzes first."
        );
      }
      questions.splice(idx, 1);
    },
  };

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
    "/api/v1/questions",
    createQuestionRouter(service, createAuthenticateMiddleware(authDeps))
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return {
    app,
    questionCatId: categories[0].id,
    articleCatId: categories[1].id,
    existingQuizQuestionId: questions[0].id,
  };
}

describe("Question Bank CMS API", () => {
  it("rejects unauthenticated and inactive admin requests (401 / 403)", async () => {
    const { app } = createInMemoryQuestionsApp();

    const unauthRes = await request(app).get("/api/v1/questions/admin");
    assert.equal(unauthRes.status, 401);

    const inactiveRes = await request(app)
      .post("/api/v1/questions")
      .set("Authorization", "Bearer inactive-token")
      .send({});
    assert.equal(inactiveRes.status, 403);
  });

  it("enforces 4 options with exactly 1 correct option and valid question categories", async () => {
    const { app, articleCatId } = createInMemoryQuestionsApp();

    // Only 3 options -> 400
    const threeOpts = await request(app)
      .post("/api/v1/questions")
      .set("Authorization", "Bearer educator-token")
      .send({
        questionText: "Sample question",
        slug: "sample-question-3-opts",
        options: [
          { optionText: "A", isCorrect: true },
          { optionText: "B", isCorrect: false },
          { optionText: "C", isCorrect: false },
        ],
      });
    assert.equal(threeOpts.status, 400);

    // 2 correct options -> 400
    const twoCorrect = await request(app)
      .post("/api/v1/questions")
      .set("Authorization", "Bearer educator-token")
      .send({
        questionText: "Sample question",
        slug: "sample-question-2-correct",
        options: [
          { optionText: "A", isCorrect: true },
          { optionText: "B", isCorrect: true },
          { optionText: "C", isCorrect: false },
          { optionText: "D", isCorrect: false },
        ],
      });
    assert.equal(twoCorrect.status, 400);

    // Wrong category contentType -> 400
    const wrongCat = await request(app)
      .post("/api/v1/questions")
      .set("Authorization", "Bearer educator-token")
      .send({
        questionText: "Sample question",
        slug: "sample-question-wrong-cat",
        categoryIds: [articleCatId],
        options: [
          { optionText: "A", isCorrect: true },
          { optionText: "B", isCorrect: false },
          { optionText: "C", isCorrect: false },
          { optionText: "D", isCorrect: false },
        ],
      });
    assert.equal(wrongCat.status, 400);
  });

  it("prevents deleting questions associated with existing quizzes (409)", async () => {
    const { app, existingQuizQuestionId } = createInMemoryQuestionsApp();

    const delRes = await request(app)
      .delete(`/api/v1/questions/${existingQuizQuestionId}`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(delRes.status, 409);
    assert.equal(delRes.body.error.code, "QUESTION_IN_USE");
  });

  it("prevents answer leakage in public endpoints, grades answers via POST /:slug/check, and supports publish/edit/unpublish/delete", async () => {
    const { app, questionCatId } = createInMemoryQuestionsApp();

    // Create draft
    const createRes = await request(app)
      .post("/api/v1/questions")
      .set("Authorization", "Bearer educator-token")
      .send({
        questionText: "Which Article empowers Parliament on inter-state river water disputes?",
        slug: "article-262-river-disputes",
        explanation: "Article 262 covers inter-state river water disputes.",
        difficulty: "foundation",
        topic: "Federalism",
        marks: 2,
        negativeMarks: 0.66,
        options: [
          { optionText: "Article 131", isCorrect: false },
          { optionText: "Article 262", isCorrect: true },
          { optionText: "Article 280", isCorrect: false },
          { optionText: "Article 312", isCorrect: false },
        ],
      });
    assert.equal(createRes.status, 201);
    const questionId = createRes.body.data.id as string;

    // Duplicate slug rejected (409)
    const dupRes = await request(app)
      .post("/api/v1/questions")
      .set("Authorization", "Bearer educator-token")
      .send({
        questionText: "Duplicate slug",
        slug: "article-262-river-disputes",
        options: [
          { optionText: "A", isCorrect: true },
          { optionText: "B", isCorrect: false },
          { optionText: "C", isCorrect: false },
          { optionText: "D", isCorrect: false },
        ],
      });
    assert.equal(dupRes.status, 409);

    // Draft hidden publicly
    const draftList = await request(app).get("/api/v1/questions");
    assert.equal(draftList.status, 200);
    assert.equal(draftList.body.data.items.length, 0);

    const draftDetail = await request(app).get(
      "/api/v1/questions/article-262-river-disputes"
    );
    assert.equal(draftDetail.status, 404);

    // Publish without category rejected (400)
    const pubFail = await request(app)
      .patch(`/api/v1/questions/${questionId}/publish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(pubFail.status, 400);

    // Assign category and publish
    const assignCat = await request(app)
      .patch(`/api/v1/questions/${questionId}`)
      .set("Authorization", "Bearer educator-token")
      .send({ categoryIds: [questionCatId] });
    assert.equal(assignCat.status, 200);

    const pubOk = await request(app)
      .patch(`/api/v1/questions/${questionId}/publish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(pubOk.status, 200);
    assert.equal(pubOk.body.data.status, "published");
    const publishedAt = pubOk.body.data.publishedAt;
    assert.ok(publishedAt);

    // Edit published question preserves status & publishedAt
    const editPub = await request(app)
      .patch(`/api/v1/questions/${questionId}`)
      .set("Authorization", "Bearer educator-token")
      .send({ topic: "Constitutional Federalism" });
    assert.equal(editPub.status, 200);
    assert.equal(editPub.body.data.status, "published");
    assert.equal(editPub.body.data.publishedAt, publishedAt);

    // Public list & detail NEVER leak isCorrect, correctOptionId, or explanation
    const pubList = await request(app).get(
      "/api/v1/questions?category=indian-polity&difficulty=foundation&q=Federalism&page=1&limit=10"
    );
    assert.equal(pubList.status, 200);
    assert.equal(pubList.body.data.items.length, 1);
    const listedItem = pubList.body.data.items[0];
    assert.equal("explanation" in listedItem, false);
    for (const opt of listedItem.options) {
      assert.equal("isCorrect" in opt, false);
    }

    const pubDetail = await request(app).get(
      "/api/v1/questions/article-262-river-disputes"
    );
    assert.equal(pubDetail.status, 200);
    assert.equal("explanation" in pubDetail.body.data, false);
    for (const opt of pubDetail.body.data.options) {
      assert.equal("isCorrect" in opt, false);
    }

    // Check incorrect and correct answers via POST /:slug/check
    const wrongOptionId = pubDetail.body.data.options[0].id as string;
    const rightOptionId = pubDetail.body.data.options[1].id as string;

    const wrongCheck = await request(app)
      .post("/api/v1/questions/article-262-river-disputes/check")
      .send({ selectedOptionId: wrongOptionId });
    assert.equal(wrongCheck.status, 200);
    assert.equal(wrongCheck.body.data.isCorrect, false);
    assert.equal(wrongCheck.body.data.correctOptionId, rightOptionId);
    assert.equal(
      wrongCheck.body.data.explanation,
      "Article 262 covers inter-state river water disputes."
    );

    const rightCheck = await request(app)
      .post("/api/v1/questions/article-262-river-disputes/check")
      .send({ selectedOptionId: rightOptionId });
    assert.equal(rightCheck.status, 200);
    assert.equal(rightCheck.body.data.isCorrect, true);

    // Unpublish hides publicly while preserving content
    const unpubRes = await request(app)
      .patch(`/api/v1/questions/${questionId}/unpublish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(unpubRes.status, 200);
    assert.equal(unpubRes.body.data.status, "draft");

    const afterUnpub = await request(app).get(
      "/api/v1/questions/article-262-river-disputes"
    );
    assert.equal(afterUnpub.status, 404);

    // Delete standalone question succeeds
    const delOk = await request(app)
      .delete(`/api/v1/questions/${questionId}`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(delOk.status, 200);
  });
});
