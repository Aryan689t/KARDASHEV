import type { Prisma, PublishStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/errorHandler";
import { resolveRestoredSlug } from "../utils/archival";
import { mapPrismaError } from "../utils/prismaErrors";

export interface ListPublicUpdatesOptions {
  page: number;
  limit: number;
  category?: string;
  q?: string;
  sort: "latest" | "older";
}

export interface ListAdminUpdatesOptions {
  page: number;
  limit: number;
  status?: PublishStatus;
  categoryId?: string;
  q?: string;
  deletedView?: "active" | "archived" | "all";
}

export interface CreateUpdateInput {
  title: string;
  slug: string;
  description?: string | null;
  organization?: string | null;
  officialUrl?: string | null;
  notificationDate?: Date | null;
  deadline?: Date | null;
  categoryIds: string[];
}

export interface UpdateUpdateInput {
  title?: string;
  slug?: string;
  description?: string | null;
  organization?: string | null;
  officialUrl?: string | null;
  notificationDate?: Date | null;
  deadline?: Date | null;
  categoryIds?: string[];
}

const updateInclude = {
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
} satisfies Prisma.UpdateInclude;

async function assertValidUpdateCategoryIds(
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
      contentType: "update",
    },
    select: { id: true },
  });

  if (found.length !== uniqueIds.length) {
    throw new AppError(
      400,
      "INVALID_CATEGORIES",
      "One or more categoryIds are invalid or do not belong to update categories."
    );
  }

  return uniqueIds;
}

export const updateService = {
  async listPublishedUpdates(options: ListPublicUpdatesOptions) {
    const where: Prisma.UpdateWhereInput = {
      status: "published",
      deletedAt: null,
      ...(options.category
        ? {
            categories: {
              some: {
                category: {
                  slug: options.category,
                  contentType: "update",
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
              { organization: { contains: options.q, mode: "insensitive" } },
              { description: { contains: options.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.update.count({ where }),
      prisma.update.findMany({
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
          description: true,
          organization: true,
          officialUrl: true,
          notificationDate: true,
          deadline: true,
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

  async getPublishedUpdateBySlug(slug: string) {
    const update = await prisma.update.findFirst({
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
        organization: true,
        officialUrl: true,
        notificationDate: true,
        deadline: true,
        publishedAt: true,
        updatedAt: true,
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
      },
    });

    if (!update) {
      throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
    }

    return update;
  },

  async listAdminUpdates(options: ListAdminUpdatesOptions) {
    const deletedFilter: Prisma.UpdateWhereInput =
      options.deletedView === "archived"
        ? { deletedAt: { not: null } }
        : options.deletedView === "all"
          ? {}
          : { deletedAt: null };

    const where: Prisma.UpdateWhereInput = {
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
              { organization: { contains: options.q, mode: "insensitive" } },
              { description: { contains: options.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.update.count({ where }),
      prisma.update.findMany({
        where,
        orderBy: [{ updatedAt: "desc" }],
        skip: (options.page - 1) * options.limit,
        take: options.limit,
        include: updateInclude,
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

  async getAdminUpdateById(id: string) {
    const update = await prisma.update.findUnique({
      where: { id },
      include: updateInclude,
    });

    if (!update) {
      throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
    }

    return update;
  },

  async createUpdate(input: CreateUpdateInput, createdBy: string) {
    try {
      return await prisma.$transaction(async (tx) => {
        const validCategoryIds = await assertValidUpdateCategoryIds(
          tx,
          input.categoryIds
        );

        const created = await tx.update.create({
          data: {
            title: input.title,
            slug: input.slug,
            description: input.description ?? null,
            organization: input.organization ?? null,
            officialUrl: input.officialUrl ?? null,
            notificationDate: input.notificationDate ?? null,
            deadline: input.deadline ?? null,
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
          },
          include: updateInclude,
        });

        return created;
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique: "An exam update with this slug already exists.",
      });
    }
  },

  async updateUpdate(id: string, input: UpdateUpdateInput) {
    try {
      return await prisma.$transaction(async (tx) => {
        const existing = await tx.update.findUnique({
          where: { id },
          select: { id: true },
        });

        if (!existing) {
          throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
        }

        const data: Prisma.UpdateUpdateInput = {};
        if (input.title !== undefined) data.title = input.title;
        if (input.slug !== undefined) data.slug = input.slug;
        if (input.description !== undefined) {
          data.description = input.description;
        }
        if (input.organization !== undefined) {
          data.organization = input.organization;
        }
        if (input.officialUrl !== undefined) {
          data.officialUrl = input.officialUrl;
        }
        if (input.notificationDate !== undefined) {
          data.notificationDate = input.notificationDate;
        }
        if (input.deadline !== undefined) {
          data.deadline = input.deadline;
        }

        if (input.categoryIds !== undefined) {
          const validCategoryIds = await assertValidUpdateCategoryIds(
            tx,
            input.categoryIds
          );
          await tx.updateCategory.deleteMany({
            where: { updateId: id },
          });
          if (validCategoryIds.length > 0) {
            await tx.updateCategory.createMany({
              data: validCategoryIds.map((categoryId) => ({
                updateId: id,
                categoryId,
              })),
            });
          }
        }

        return tx.update.update({
          where: { id },
          data,
          include: updateInclude,
        });
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique: "An exam update with this slug already exists.",
      });
    }
  },

  async publishUpdate(id: string) {
    const existing = await prisma.update.findUnique({
      where: { id },
      include: {
        categories: {
          where: { category: { contentType: "update" } },
          select: { categoryId: true },
        },
      },
    });

    if (!existing) {
      throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
    }

    if (!existing.title.trim()) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_FAILED",
        "An exam update must have a non-empty title before publishing."
      );
    }

    if (existing.deletedAt) {
      throw new AppError(
        409,
        "UPDATE_ARCHIVED",
        "Restore this archived exam update before publishing."
      );
    }

    if (existing.categories.length === 0) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_FAILED",
        "Assign at least one update category before publishing."
      );
    }

    return prisma.update.update({
      where: { id },
      data: {
        status: "published",
        publishedAt: existing.publishedAt ?? new Date(),
      },
      include: updateInclude,
    });
  },

  async unpublishUpdate(id: string) {
    const existing = await prisma.update.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
    }

    return prisma.update.update({
      where: { id },
      data: {
        status: "draft",
      },
      include: updateInclude,
    });
  },

  async deleteUpdate(id: string, actorId?: string) {
    const existing = await prisma.update.findUnique({
      where: { id },
      select: { id: true, deletedAt: true },
    });

    if (!existing) {
      throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
    }

    if (existing.deletedAt) {
      return prisma.update.findUnique({ where: { id }, include: updateInclude });
    }

    return prisma.update.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedBy: actorId ?? null,
        status: "archived",
      },
      include: updateInclude,
    });
  },

  async restoreUpdate(id: string) {
    const existing = await prisma.update.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });

    if (!existing) {
      throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
    }

    const restoredSlug = await resolveRestoredSlug(
      existing.slug,
      async (candidate) => {
        const conflict = await prisma.update.findFirst({
          where: { slug: candidate, id: { not: id } },
          select: { id: true },
        });
        return Boolean(conflict);
      }
    );

    return prisma.update.update({
      where: { id },
      data: {
        slug: restoredSlug,
        deletedAt: null,
        deletedBy: null,
        status: "draft",
      },
      include: updateInclude,
    });
  },

  async permanentDeleteUpdate(id: string) {
    const existing = await prisma.update.findUnique({
      where: { id },
      select: { id: true, deletedAt: true },
    });

    if (!existing) {
      throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
    }
    if (!existing.deletedAt) {
      throw new AppError(
        409,
        "ARCHIVE_REQUIRED_BEFORE_PERMANENT_DELETE",
        "Move this exam update to archive before permanently deleting it."
      );
    }

    await prisma.update.delete({
      where: { id },
    });
  },
};

export type UpdateService = Omit<
  typeof updateService,
  "deleteUpdate" | "restoreUpdate" | "permanentDeleteUpdate"
> & {
  deleteUpdate: (id: string, actorId?: string) => Promise<unknown>;
  restoreUpdate?: typeof updateService.restoreUpdate;
  permanentDeleteUpdate?: typeof updateService.permanentDeleteUpdate;
};
