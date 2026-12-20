import type {
  Prisma,
  PublishStatus,
  QuestionDifficulty,
} from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/errorHandler";
import { resolveRestoredSlug } from "../utils/archival";
import { mapPrismaError } from "../utils/prismaErrors";

export interface ListPublicQuestionsOptions {
  page: number;
  limit: number;
  category?: string;
  difficulty?: QuestionDifficulty;
  q?: string;
}

export interface ListAdminQuestionsOptions {
  page: number;
  limit: number;
  status?: PublishStatus;
  difficulty?: QuestionDifficulty;
  categoryId?: string;
  q?: string;
  deletedView?: "active" | "archived" | "all";
}

export interface QuestionOptionInput {
  optionText: string;
  isCorrect: boolean;
}

export interface CreateQuestionInput {
  questionText: string;
  slug: string;
  explanation?: string | null;
  difficulty: QuestionDifficulty;
  topic?: string | null;
  marks: number;
  negativeMarks: number;
  categoryIds: string[];
  options: QuestionOptionInput[];
}

export interface UpdateQuestionInput {
  questionText?: string;
  slug?: string;
  explanation?: string | null;
  difficulty?: QuestionDifficulty;
  topic?: string | null;
  marks?: number;
  negativeMarks?: number;
  categoryIds?: string[];
  options?: QuestionOptionInput[];
}

// Explicit public projection: NEVER includes `isCorrect` or `explanation`.
const publicQuestionSelect = {
  id: true,
  slug: true,
  questionText: true,
  difficulty: true,
  topic: true,
  marks: true,
  negativeMarks: true,
  publishedAt: true,
  categories: {
    where: { category: { isActive: true } },
    select: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  },
  options: {
    orderBy: { displayOrder: "asc" as const },
    select: {
      id: true,
      optionText: true,
      displayOrder: true,
    },
  },
} satisfies Prisma.QuestionSelect;

const adminQuestionInclude = {
  creator: {
    select: {
      id: true,
      fullName: true,
    },
  },
  categories: {
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
          isActive: true,
        },
      },
    },
  },
  options: {
    orderBy: { displayOrder: "asc" as const },
    select: {
      id: true,
      optionText: true,
      isCorrect: true,
      displayOrder: true,
    },
  },
} satisfies Prisma.QuestionInclude;

async function assertValidQuestionCategoryIds(
  tx: Prisma.TransactionClient,
  categoryIds: string[]
): Promise<string[]> {
  const uniqueIds = [...new Set(categoryIds)];
  if (uniqueIds.length === 0) {
    return [];
  }

  const found = await tx.category.findMany({
    where: {
      id: { in: uniqueIds },
      contentType: "question",
    },
    select: { id: true },
  });

  if (found.length !== uniqueIds.length) {
    throw new AppError(
      400,
      "INVALID_CATEGORIES",
      "One or more categoryIds are invalid or do not belong to question categories."
    );
  }

  return uniqueIds;
}

export const questionService = {
  async listPublishedQuestions(options: ListPublicQuestionsOptions) {
    const where: Prisma.QuestionWhereInput = {
      status: "published",
      deletedAt: null,
      ...(options.difficulty ? { difficulty: options.difficulty } : {}),
      ...(options.category
        ? {
            categories: {
              some: {
                category: {
                  slug: options.category,
                  contentType: "question",
                  isActive: true,
                },
              },
            },
          }
        : {}),
      ...(options.q
        ? {
            OR: [
              { questionText: { contains: options.q, mode: "insensitive" } },
              { topic: { contains: options.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.question.count({ where }),
      prisma.question.findMany({
        where,
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        skip: (options.page - 1) * options.limit,
        take: options.limit,
        select: publicQuestionSelect,
      }),
    ]);

    return {
      items,
      pagination: {
        page: options.page,
        limit: options.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / options.limit)),
      },
    };
  },

  async getPublishedQuestionBySlug(slug: string) {
    const question = await prisma.question.findFirst({
      where: {
        slug,
        status: "published",
        deletedAt: null,
      },
      select: publicQuestionSelect,
    });

    if (!question) {
      throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
    }

    return question;
  },

  async checkPublicAnswer(slug: string, selectedOptionId: string) {
    const question = await prisma.question.findFirst({
      where: {
        slug,
        status: "published",
        deletedAt: null,
      },
      select: {
        id: true,
        explanation: true,
        options: {
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            isCorrect: true,
          },
        },
      },
    });

    if (!question) {
      throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
    }

    const selected = question.options.find((o) => o.id === selectedOptionId);
    if (!selected) {
      throw new AppError(
        400,
        "INVALID_OPTION",
        "Selected option does not belong to this question."
      );
    }

    const correctOption = question.options.find((o) => o.isCorrect);

    return {
      questionId: question.id,
      selectedOptionId,
      isCorrect: selected.isCorrect,
      correctOptionId: correctOption?.id ?? null,
      explanation: question.explanation,
    };
  },

  async listAdminQuestions(options: ListAdminQuestionsOptions) {
    const deletedFilter: Prisma.QuestionWhereInput =
      options.deletedView === "archived"
        ? { deletedAt: { not: null } }
        : options.deletedView === "all"
          ? {}
          : { deletedAt: null };

    const where: Prisma.QuestionWhereInput = {
      ...deletedFilter,
      ...(options.status ? { status: options.status } : {}),
      ...(options.difficulty ? { difficulty: options.difficulty } : {}),
      ...(options.categoryId
        ? {
            categories: {
              some: { categoryId: options.categoryId },
            },
          }
        : {}),
      ...(options.q
        ? {
            OR: [
              { questionText: { contains: options.q, mode: "insensitive" } },
              { topic: { contains: options.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.question.count({ where }),
      prisma.question.findMany({
        where,
        orderBy: [{ updatedAt: "desc" }],
        skip: (options.page - 1) * options.limit,
        take: options.limit,
        include: adminQuestionInclude,
      }),
    ]);

    return {
      items,
      pagination: {
        page: options.page,
        limit: options.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / options.limit)),
      },
    };
  },

  async getAdminQuestionById(id: string) {
    const question = await prisma.question.findUnique({
      where: { id },
      include: adminQuestionInclude,
    });

    if (!question) {
      throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
    }

    return question;
  },

  async createQuestion(input: CreateQuestionInput, createdBy: string) {
    try {
      return await prisma.$transaction(async (tx) => {
        const validCategoryIds = await assertValidQuestionCategoryIds(
          tx,
          input.categoryIds
        );

        return tx.question.create({
          data: {
            questionText: input.questionText,
            slug: input.slug,
            explanation: input.explanation ?? null,
            difficulty: input.difficulty,
            topic: input.topic ?? null,
            marks: input.marks,
            negativeMarks: input.negativeMarks,
            status: "draft",
            createdBy,
            publishedAt: null,
            options: {
              create: input.options.map((opt, index) => ({
                optionText: opt.optionText,
                isCorrect: opt.isCorrect,
                displayOrder: index + 1,
              })),
            },
            categories:
              validCategoryIds.length > 0
                ? {
                    create: validCategoryIds.map((categoryId) => ({
                      categoryId,
                    })),
                  }
                : undefined,
          },
          include: adminQuestionInclude,
        });
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique: "A question with this slug already exists.",
      });
    }
  },

  async updateQuestion(id: string, input: UpdateQuestionInput) {
    try {
      return await prisma.$transaction(async (tx) => {
        const existing = await tx.question.findUnique({
          where: { id },
          select: { id: true },
        });

        if (!existing) {
          throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
        }

        const data: Prisma.QuestionUpdateInput = {};
        if (input.questionText !== undefined) {
          data.questionText = input.questionText;
        }
        if (input.slug !== undefined) data.slug = input.slug;
        if (input.explanation !== undefined) {
          data.explanation = input.explanation;
        }
        if (input.difficulty !== undefined) data.difficulty = input.difficulty;
        if (input.topic !== undefined) data.topic = input.topic;
        if (input.marks !== undefined) data.marks = input.marks;
        if (input.negativeMarks !== undefined) {
          data.negativeMarks = input.negativeMarks;
        }

        if (input.options !== undefined) {
          const inUse = await tx.quizQuestion.findFirst({
            where: {
              questionId: id,
              OR: [
                { quiz: { status: "published" } },
                { quiz: { attempts: { some: { status: "in_progress" } } } },
              ],
            },
            select: { quizId: true },
          });

          if (inUse) {
            throw new AppError(
              409,
              "QUESTION_IN_USE",
              "Cannot modify answer options while this question is used by a published mock test or active attempt."
            );
          }

          await tx.questionOption.deleteMany({
            where: { questionId: id },
          });
          await tx.questionOption.createMany({
            data: input.options.map((opt, index) => ({
              questionId: id,
              optionText: opt.optionText,
              isCorrect: opt.isCorrect,
              displayOrder: index + 1,
            })),
          });
        }

        if (input.categoryIds !== undefined) {
          const validCategoryIds = await assertValidQuestionCategoryIds(
            tx,
            input.categoryIds
          );
          await tx.questionCategory.deleteMany({
            where: { questionId: id },
          });
          if (validCategoryIds.length > 0) {
            await tx.questionCategory.createMany({
              data: validCategoryIds.map((categoryId) => ({
                questionId: id,
                categoryId,
              })),
            });
          }
        }

        return tx.question.update({
          where: { id },
          data,
          include: adminQuestionInclude,
        });
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique: "A question with this slug already exists.",
      });
    }
  },

  async publishQuestion(id: string) {
    const existing = await prisma.question.findUnique({
      where: { id },
      include: {
        options: {
          select: { id: true, optionText: true, isCorrect: true },
        },
        categories: {
          where: { category: { contentType: "question" } },
          select: { categoryId: true },
        },
      },
    });

    if (!existing) {
      throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
    }

    if (existing.deletedAt) {
      throw new AppError(
        409,
        "QUESTION_ARCHIVED",
        "Restore this archived question before publishing."
      );
    }

    if (!existing.questionText.trim()) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_FAILED",
        "Question text is required before publishing."
      );
    }

    if (
      existing.options.length !== 4 ||
      existing.options.some((o) => !o.optionText.trim()) ||
      existing.options.filter((o) => o.isCorrect).length !== 1
    ) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_FAILED",
        "A question must have 4 non-empty options with exactly one correct answer before publishing."
      );
    }

    if (existing.categories.length === 0) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_FAILED",
        "Assign at least one question category before publishing."
      );
    }

    return prisma.question.update({
      where: { id },
      data: {
        status: "published",
        publishedAt: existing.publishedAt ?? new Date(),
      },
      include: adminQuestionInclude,
    });
  },

  async unpublishQuestion(id: string) {
    const existing = await prisma.question.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
    }

    const inUse = await prisma.quizQuestion.findFirst({
      where: {
        questionId: id,
        OR: [
          { quiz: { status: "published" } },
          { quiz: { attempts: { some: { status: "in_progress" } } } },
        ],
      },
      select: { quizId: true },
    });

    if (inUse) {
      throw new AppError(
        409,
        "QUESTION_IN_USE",
        "Cannot unpublish a question that is used by a published mock test or active attempt."
      );
    }

    return prisma.question.update({
      where: { id },
      data: {
        status: "draft",
      },
      include: adminQuestionInclude,
    });
  },

  async deleteQuestion(id: string, actorId?: string) {
    const existing = await prisma.question.findUnique({
      where: { id },
      select: {
        id: true,
        quizId: true,
        deletedAt: true,
        _count: { select: { quizQuestions: true, quizAnswers: true } },
      },
    });

    if (!existing) {
      throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
    }

    if (existing.quizId || existing._count.quizQuestions > 0) {
      throw new AppError(
        409,
        "QUESTION_IN_USE",
        "Cannot archive or delete a question that is assigned to a quiz. Remove it from quizzes first."
      );
    }

    if (existing.deletedAt) {
      return prisma.question.findUnique({
        where: { id },
        include: adminQuestionInclude,
      });
    }

    return prisma.question.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedBy: actorId ?? null,
        status: "archived",
      },
      include: adminQuestionInclude,
    });
  },

  async restoreQuestion(id: string) {
    const existing = await prisma.question.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });

    if (!existing) {
      throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
    }

    const restoredSlug = await resolveRestoredSlug(
      existing.slug,
      async (candidate) => {
        const conflict = await prisma.question.findFirst({
          where: { slug: candidate, id: { not: id } },
          select: { id: true },
        });
        return Boolean(conflict);
      }
    );

    return prisma.question.update({
      where: { id },
      data: {
        slug: restoredSlug,
        deletedAt: null,
        deletedBy: null,
        status: "draft",
      },
      include: adminQuestionInclude,
    });
  },

  async permanentDeleteQuestion(id: string) {
    const existing = await prisma.question.findUnique({
      where: { id },
      select: {
        id: true,
        quizId: true,
        deletedAt: true,
        _count: { select: { quizQuestions: true, quizAnswers: true } },
      },
    });

    if (!existing) {
      throw new AppError(404, "QUESTION_NOT_FOUND", "Question not found.");
    }

    if (!existing.deletedAt) {
      throw new AppError(
        409,
        "ARCHIVE_REQUIRED_BEFORE_PERMANENT_DELETE",
        "Move this question to archive before permanently deleting it."
      );
    }

    if (
      existing.quizId ||
      existing._count.quizQuestions > 0 ||
      existing._count.quizAnswers > 0
    ) {
      throw new AppError(
        409,
        "QUESTION_IN_USE",
        "Cannot permanently delete a question referenced by quizzes or historical attempts."
      );
    }

    await prisma.question.delete({
      where: { id },
    });
  },
};

export type QuestionService = Omit<
  typeof questionService,
  "deleteQuestion" | "restoreQuestion" | "permanentDeleteQuestion"
> & {
  deleteQuestion: (id: string, actorId?: string) => Promise<unknown>;
  restoreQuestion?: typeof questionService.restoreQuestion;
  permanentDeleteQuestion?: typeof questionService.permanentDeleteQuestion;
};
