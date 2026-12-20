import type { Prisma, PublishStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/errorHandler";
import { resolveRestoredSlug } from "../utils/archival";
import { mapPrismaError } from "../utils/prismaErrors";
import { hasMeaningfulTiptapContent } from "../validators/article.validators";

export interface ListPublicArticlesOptions {
  page: number;
  limit: number;
  category?: string;
  q?: string;
  sort: "latest" | "older";
}

export interface ListAdminArticlesOptions {
  page: number;
  limit: number;
  status?: PublishStatus;
  categoryId?: string;
  q?: string;
  deletedView?: "active" | "archived" | "all";
}

export interface CreateArticleInput {
  title: string;
  slug: string;
  excerpt?: string | null;
  content: Prisma.InputJsonValue;
  featuredImageUrl?: string | null;
  categoryIds: string[];
}

export interface UpdateArticleInput {
  title?: string;
  slug?: string;
  excerpt?: string | null;
  content?: Prisma.InputJsonValue;
  featuredImageUrl?: string | null;
  categoryIds?: string[];
}

const articleInclude = {
  author: {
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
} satisfies Prisma.ArticleInclude;

async function assertValidArticleCategoryIds(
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
      contentType: "article",
    },
    select: { id: true },
  });

  if (found.length !== uniqueIds.length) {
    throw new AppError(
      400,
      "INVALID_CATEGORIES",
      "One or more categoryIds are invalid or do not belong to article categories."
    );
  }

  return uniqueIds;
}

export const articleService = {
  async listPublishedArticles(options: ListPublicArticlesOptions) {
    const where: Prisma.ArticleWhereInput = {
      status: "published",
      deletedAt: null,
      ...(options.category
        ? {
            categories: {
              some: {
                category: {
                  slug: options.category,
                  contentType: "article",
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
              { excerpt: { contains: options.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.article.count({ where }),
      prisma.article.findMany({
        where,
        orderBy: [
          { publishedAt: options.sort === "older" ? "asc" : "desc" },
          { createdAt: "desc" },
        ],
        skip: (options.page - 1) * options.limit,
        take: options.limit,
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          featuredImageUrl: true,
          publishedAt: true,
          categories: {
            where: { category: { isActive: true } },
            select: {
              category: {
                select: { id: true, name: true, slug: true },
              },
            },
          },
        },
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

  async getPublishedArticleBySlug(slug: string) {
    const article = await prisma.article.findFirst({
      where: {
        slug,
        status: "published",
        deletedAt: null,
      },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        content: true,
        featuredImageUrl: true,
        publishedAt: true,
        updatedAt: true,
        author: {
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
      },
    });

    if (!article) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
    }

    return article;
  },

  async listAdminArticles(options: ListAdminArticlesOptions) {
    const deletedFilter: Prisma.ArticleWhereInput =
      options.deletedView === "archived"
        ? { deletedAt: { not: null } }
        : options.deletedView === "all"
          ? {}
          : { deletedAt: null };

    const where: Prisma.ArticleWhereInput = {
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
              { slug: { contains: options.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.article.count({ where }),
      prisma.article.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (options.page - 1) * options.limit,
        take: options.limit,
        include: articleInclude,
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

  async getAdminArticleById(id: string) {
    const article = await prisma.article.findUnique({
      where: { id },
      include: articleInclude,
    });

    if (!article) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
    }

    return article;
  },

  async createArticle(input: CreateArticleInput, authorId: string) {
    try {
      return await prisma.$transaction(async (tx) => {
        const validCategoryIds = await assertValidArticleCategoryIds(
          tx,
          input.categoryIds
        );

        return tx.article.create({
          data: {
            title: input.title,
            slug: input.slug,
            excerpt: input.excerpt ?? null,
            content: input.content,
            featuredImageUrl: input.featuredImageUrl ?? null,
            status: "draft",
            authorId,
            ...(validCategoryIds.length > 0
              ? {
                  categories: {
                    createMany: {
                      data: validCategoryIds.map((categoryId) => ({
                        categoryId,
                      })),
                    },
                  },
                }
              : {}),
          },
          include: articleInclude,
        });
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique: "An article with this slug already exists.",
      });
    }
  },

  async updateArticle(id: string, input: UpdateArticleInput) {
    try {
      return await prisma.$transaction(async (tx) => {
        const existing = await tx.article.findUnique({ where: { id } });
        if (!existing) {
          throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
        }

        const validCategoryIds =
          input.categoryIds !== undefined
            ? await assertValidArticleCategoryIds(tx, input.categoryIds)
            : undefined;

        if (validCategoryIds !== undefined) {
          await tx.articleCategory.deleteMany({ where: { articleId: id } });
          if (validCategoryIds.length > 0) {
            await tx.articleCategory.createMany({
              data: validCategoryIds.map((categoryId) => ({
                articleId: id,
                categoryId,
              })),
            });
          }
        }

        return tx.article.update({
          where: { id },
          data: {
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.slug !== undefined ? { slug: input.slug } : {}),
            ...(input.excerpt !== undefined ? { excerpt: input.excerpt } : {}),
            ...(input.content !== undefined ? { content: input.content } : {}),
            ...(input.featuredImageUrl !== undefined
              ? { featuredImageUrl: input.featuredImageUrl }
              : {}),
          },
          include: articleInclude,
        });
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique: "An article with this slug already exists.",
        notFound: "Article not found.",
      });
    }
  },

  async publishArticle(id: string) {
    const existing = await prisma.article.findUnique({
      where: { id },
      include: articleInclude,
    });
    if (!existing) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
    }

    if (existing.title.trim().length < 3) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_ERROR",
        "Article must have a valid title before publishing."
      );
    }

    if (existing.deletedAt) {
      throw new AppError(
        409,
        "ARTICLE_ARCHIVED",
        "Restore this archived article before publishing."
      );
    }

    if (existing.categories.length === 0) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_ERROR",
        "Assign at least one category before publishing."
      );
    }

    if (!hasMeaningfulTiptapContent(existing.content)) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_ERROR",
        "Article must have meaningful content before publishing."
      );
    }

    return prisma.article.update({
      where: { id },
      data: {
        status: "published",
        publishedAt: existing.publishedAt ?? new Date(),
      },
      include: articleInclude,
    });
  },

  async unpublishArticle(id: string) {
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
    }

    return prisma.article.update({
      where: { id },
      data: {
        status: "draft",
      },
      include: articleInclude,
    });
  },

  async archiveArticle(id: string) {
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
    }

    return prisma.article.update({
      where: { id },
      data: {
        status: "archived",
      },
      include: articleInclude,
    });
  },

  async deleteArticle(id: string, actorId?: string) {
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
    }

    if (existing.deletedAt) {
      return existing;
    }

    return prisma.article.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedBy: actorId ?? null,
        status: "archived",
      },
      include: articleInclude,
    });
  },

  async restoreArticle(id: string) {
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
    }

    const restoredSlug = await resolveRestoredSlug(
      existing.slug,
      async (candidate) => {
        const conflict = await prisma.article.findFirst({
          where: { slug: candidate, id: { not: id } },
          select: { id: true },
        });
        return Boolean(conflict);
      }
    );

    return prisma.article.update({
      where: { id },
      data: {
        slug: restoredSlug,
        deletedAt: null,
        deletedBy: null,
        status: "draft",
      },
      include: articleInclude,
    });
  },

  async permanentDeleteArticle(id: string) {
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
    }
    if (!existing.deletedAt) {
      throw new AppError(
        409,
        "ARCHIVE_REQUIRED_BEFORE_PERMANENT_DELETE",
        "Move this article to archive before permanently deleting it."
      );
    }

    await prisma.article.delete({ where: { id } });
  },
};

export type ArticleService = Omit<
  typeof articleService,
  "deleteArticle" | "restoreArticle" | "permanentDeleteArticle"
> & {
  deleteArticle: (id: string, actorId?: string) => Promise<unknown>;
  restoreArticle?: typeof articleService.restoreArticle;
  permanentDeleteArticle?: typeof articleService.permanentDeleteArticle;
};
