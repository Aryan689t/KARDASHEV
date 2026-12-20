import type { Prisma, PublishStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/errorHandler";
import { resolveRestoredSlug } from "../utils/archival";
import { mapPrismaError } from "../utils/prismaErrors";

export interface ListPublicQuizzesOptions {
  page: number;
  limit: number;
  category?: string;
  q?: string;
}

export interface ListAdminQuizzesOptions {
  page: number;
  limit: number;
  status?: PublishStatus;
  categoryId?: string;
  q?: string;
  deletedView?: "active" | "archived" | "all";
}

export interface QuizQuestionInput {
  questionId: string;
  marksOverride?: number | null;
  negativeMarksOverride?: number | null;
}

export interface CreateQuizInput {
  title: string;
  slug: string;
  description?: string | null;
  instructions?: string | null;
  durationMinutes?: number | null;
  categoryIds: string[];
  questions: QuizQuestionInput[];
}

export interface UpdateQuizInput {
  title?: string;
  slug?: string;
  description?: string | null;
  instructions?: string | null;
  durationMinutes?: number | null;
  categoryIds?: string[];
  questions?: QuizQuestionInput[];
}

const adminQuizInclude = {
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
  quizQuestions: {
    orderBy: { displayOrder: "asc" as const },
    include: {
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
        },
      },
    },
  },
  _count: {
    select: {
      attempts: true,
    },
  },
} satisfies Prisma.QuizInclude;

async function assertValidQuizCategoryIds(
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
      contentType: "quiz",
    },
    select: { id: true },
  });

  if (found.length !== uniqueIds.length) {
    throw new AppError(
      400,
      "INVALID_CATEGORIES",
      "One or more categoryIds are invalid or do not belong to quiz categories."
    );
  }

  return uniqueIds;
}

async function assertValidPublishedQuestions(
  tx: Prisma.TransactionClient,
  questions: QuizQuestionInput[]
): Promise<QuizQuestionInput[]> {
  const seen = new Set<string>();
  const deduped: QuizQuestionInput[] = [];
  for (const q of questions) {
    if (seen.has(q.questionId)) {
      throw new AppError(
        400,
        "DUPLICATE_QUESTIONS",
        "A question cannot be added more than once to the same mock test."
      );
    }
    seen.add(q.questionId);
    deduped.push(q);
  }

  if (deduped.length === 0) {
    return [];
  }

  const found = await tx.question.findMany({
    where: {
      id: { in: deduped.map((q) => q.questionId) },
      status: "published",
      deletedAt: null,
    },
    select: { id: true },
  });

  if (found.length !== deduped.length) {
    throw new AppError(
      400,
      "INVALID_QUESTIONS",
      "All selected questions must exist and have status 'published'."
    );
  }

  return deduped;
}

export const quizService = {
  async listPublishedQuizzes(options: ListPublicQuizzesOptions) {
    const where: Prisma.QuizWhereInput = {
      status: "published",
      deletedAt: null,
      ...(options.category
        ? {
            categories: {
              some: {
                category: {
                  slug: options.category,
                  contentType: "quiz",
                  isActive: true,
                },
              },
            },
          }
        : {}),
      ...(options.q
        ? {
            OR: [
              { title: { contains: options.q, mode: "insensitive" } },
              { description: { contains: options.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.quiz.count({ where }),
      prisma.quiz.findMany({
        where,
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        skip: (options.page - 1) * options.limit,
        take: options.limit,
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          durationMinutes: true,
          publishedAt: true,
          categories: {
            where: { category: { isActive: true } },
            select: {
              category: {
                select: { id: true, name: true, slug: true },
              },
            },
          },
          _count: {
            select: { quizQuestions: true },
          },
        },
      }),
    ]);

    return {
      items: items.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        description: item.description,
        durationMinutes: item.durationMinutes,
        publishedAt: item.publishedAt,
        categories: item.categories,
        questionCount: item._count.quizQuestions,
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
    const quiz = await prisma.quiz.findFirst({
      where: {
        slug,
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
        publishedAt: true,
        creator: {
          select: { id: true, fullName: true },
        },
        categories: {
          where: { category: { isActive: true } },
          select: {
            category: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
        _count: {
          select: { quizQuestions: true },
        },
      },
    });

    if (!quiz) {
      throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
    }

    return {
      id: quiz.id,
      title: quiz.title,
      slug: quiz.slug,
      description: quiz.description,
      instructions: quiz.instructions,
      durationMinutes: quiz.durationMinutes,
      publishedAt: quiz.publishedAt,
      creator: quiz.creator,
      categories: quiz.categories,
      questionCount: quiz._count.quizQuestions,
    };
  },

  async listAdminQuizzes(options: ListAdminQuizzesOptions) {
    const deletedFilter: Prisma.QuizWhereInput =
      options.deletedView === "archived"
        ? { deletedAt: { not: null } }
        : options.deletedView === "all"
          ? {}
          : { deletedAt: null };

    const where: Prisma.QuizWhereInput = {
      ...deletedFilter,
      ...(options.status ? { status: options.status } : {}),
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
              { title: { contains: options.q, mode: "insensitive" } },
              { description: { contains: options.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.quiz.count({ where }),
      prisma.quiz.findMany({
        where,
        orderBy: [{ updatedAt: "desc" }],
        skip: (options.page - 1) * options.limit,
        take: options.limit,
        include: adminQuizInclude,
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

  async getAdminQuizById(id: string) {
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: adminQuizInclude,
    });

    if (!quiz) {
      throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
    }

    return quiz;
  },

  async createQuiz(input: CreateQuizInput, createdBy: string) {
    try {
      return await prisma.$transaction(async (tx) => {
        const validCategoryIds = await assertValidQuizCategoryIds(
          tx,
          input.categoryIds
        );
        const validQuestions = await assertValidPublishedQuestions(
          tx,
          input.questions
        );

        return tx.quiz.create({
          data: {
            title: input.title,
            slug: input.slug,
            description: input.description ?? null,
            instructions: input.instructions ?? null,
            durationMinutes: input.durationMinutes ?? null,
            status: "draft",
            createdBy,
            publishedAt: null,
            categories:
              validCategoryIds.length > 0
                ? {
                    create: validCategoryIds.map((categoryId) => ({
                      categoryId,
                    })),
                  }
                : undefined,
            quizQuestions:
              validQuestions.length > 0
                ? {
                    create: validQuestions.map((q, index) => ({
                      questionId: q.questionId,
                      displayOrder: index + 1,
                      marksOverride: q.marksOverride ?? null,
                      negativeMarksOverride: q.negativeMarksOverride ?? null,
                    })),
                  }
                : undefined,
          },
          include: adminQuizInclude,
        });
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique: "A mock test with this slug already exists.",
      });
    }
  },

  async updateQuiz(id: string, input: UpdateQuizInput) {
    try {
      return await prisma.$transaction(async (tx) => {
        const existing = await tx.quiz.findUnique({
          where: { id },
          select: { id: true, _count: { select: { attempts: true } } },
        });

        if (!existing) {
          throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
        }

        const data: Prisma.QuizUpdateInput = {};
        if (input.title !== undefined) data.title = input.title;
        if (input.slug !== undefined) data.slug = input.slug;
        if (input.description !== undefined) {
          data.description = input.description;
        }
        if (input.instructions !== undefined) {
          data.instructions = input.instructions;
        }
        if (input.durationMinutes !== undefined) {
          data.durationMinutes = input.durationMinutes;
        }

        if (input.categoryIds !== undefined) {
          const validCategoryIds = await assertValidQuizCategoryIds(
            tx,
            input.categoryIds
          );
          await tx.quizCategory.deleteMany({
            where: { quizId: id },
          });
          if (validCategoryIds.length > 0) {
            await tx.quizCategory.createMany({
              data: validCategoryIds.map((categoryId) => ({
                quizId: id,
                categoryId,
              })),
            });
          }
        }

        if (input.questions !== undefined) {
          const validQuestions = await assertValidPublishedQuestions(
            tx,
            input.questions
          );
          await tx.quizQuestion.deleteMany({
            where: { quizId: id },
          });
          if (validQuestions.length > 0) {
            await tx.quizQuestion.createMany({
              data: validQuestions.map((q, index) => ({
                quizId: id,
                questionId: q.questionId,
                displayOrder: index + 1,
                marksOverride: q.marksOverride ?? null,
                negativeMarksOverride: q.negativeMarksOverride ?? null,
              })),
            });
          }
        }

        return tx.quiz.update({
          where: { id },
          data,
          include: adminQuizInclude,
        });
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique: "A mock test with this slug already exists.",
      });
    }
  },

  async publishQuiz(id: string) {
    const existing = await prisma.quiz.findUnique({
      where: { id },
      include: {
        categories: {
          where: { category: { contentType: "quiz" } },
          select: { categoryId: true },
        },
        quizQuestions: {
          include: {
            question: {
              select: { id: true, status: true, deletedAt: true },
            },
          },
        },
      },
    });

    if (!existing) {
      throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
    }

    if (existing.deletedAt) {
      throw new AppError(
        409,
        "QUIZ_ARCHIVED",
        "Restore this archived mock test before publishing."
      );
    }

    if (!existing.title.trim()) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_FAILED",
        "Mock test title is required before publishing."
      );
    }

    if (!existing.durationMinutes || existing.durationMinutes < 1) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_FAILED",
        "A valid duration (at least 1 minute) is required before publishing."
      );
    }

    if (existing.categories.length === 0) {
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

    if (
      existing.quizQuestions.some(
        (qq) => qq.question.status !== "published" || qq.question.deletedAt !== null
      )
    ) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_FAILED",
        "Archived or unpublished questions cannot be included in a published mock test."
      );
    }

    return prisma.quiz.update({
      where: { id },
      data: {
        status: "published",
        publishedAt: existing.publishedAt ?? new Date(),
      },
      include: adminQuizInclude,
    });
  },

  async unpublishQuiz(id: string) {
    const existing = await prisma.quiz.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
    }

    return prisma.quiz.update({
      where: { id },
      data: {
        status: "draft",
      },
      include: adminQuizInclude,
    });
  },

  async deleteQuiz(id: string, actorId?: string) {
    const existing = await prisma.quiz.findUnique({
      where: { id },
      select: {
        id: true,
        deletedAt: true,
      },
    });

    if (!existing) {
      throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
    }

    if (existing.deletedAt) {
      return prisma.quiz.findUnique({ where: { id }, include: adminQuizInclude });
    }

    // Soft-delete preserves QuizAttempt & QuizAnswer historical student records
    return prisma.quiz.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedBy: actorId ?? null,
        status: "archived",
      },
      include: adminQuizInclude,
    });
  },

  async restoreQuiz(id: string) {
    const existing = await prisma.quiz.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });

    if (!existing) {
      throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
    }

    const restoredSlug = await resolveRestoredSlug(
      existing.slug,
      async (candidate) => {
        const conflict = await prisma.quiz.findFirst({
          where: { slug: candidate, id: { not: id } },
          select: { id: true },
        });
        return Boolean(conflict);
      }
    );

    return prisma.quiz.update({
      where: { id },
      data: {
        slug: restoredSlug,
        deletedAt: null,
        deletedBy: null,
        status: "draft",
      },
      include: adminQuizInclude,
    });
  },

  async permanentDeleteQuiz(id: string) {
    const existing = await prisma.quiz.findUnique({
      where: { id },
      select: {
        id: true,
        deletedAt: true,
        _count: { select: { attempts: true } },
      },
    });

    if (!existing) {
      throw new AppError(404, "QUIZ_NOT_FOUND", "Mock test not found.");
    }

    if (!existing.deletedAt) {
      throw new AppError(
        409,
        "ARCHIVE_REQUIRED_BEFORE_PERMANENT_DELETE",
        "Move this mock test to archive before permanently deleting it."
      );
    }

    if (existing._count.attempts > 0) {
      throw new AppError(
        409,
        "QUIZ_HAS_ATTEMPTS",
        "Cannot permanently delete a mock test that has recorded student attempts."
      );
    }

    await prisma.quiz.delete({
      where: { id },
    });
  },
};

export type QuizService = Omit<
  typeof quizService,
  "deleteQuiz" | "restoreQuiz" | "permanentDeleteQuiz"
> & {
  deleteQuiz: (id: string, actorId?: string) => Promise<unknown>;
  restoreQuiz?: typeof quizService.restoreQuiz;
  permanentDeleteQuiz?: typeof quizService.permanentDeleteQuiz;
};
