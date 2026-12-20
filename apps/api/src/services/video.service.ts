import type { Prisma, PublishStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/errorHandler";
import { resolveRestoredSlug } from "../utils/archival";
import { mapPrismaError } from "../utils/prismaErrors";
import { extractYouTubeVideoId } from "../validators/video.validators";

export interface ListPublicVideosOptions {
  page: number;
  limit: number;
  category?: string;
  q?: string;
  sort: "latest" | "older";
}

export interface ListAdminVideosOptions {
  page: number;
  limit: number;
  status?: PublishStatus;
  categoryId?: string;
  q?: string;
  deletedView?: "active" | "archived" | "all";
}

export interface CreateVideoInput {
  title: string;
  slug: string;
  description?: string | null;
  youtubeVideoId: string;
  thumbnailUrl?: string | null;
  categoryIds: string[];
}

export interface UpdateVideoInput {
  title?: string;
  slug?: string;
  description?: string | null;
  youtubeVideoId?: string;
  thumbnailUrl?: string | null;
  categoryIds?: string[];
}

const videoInclude = {
  uploader: {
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
} satisfies Prisma.VideoInclude;

async function assertValidVideoCategoryIds(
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
      contentType: "video",
    },
    select: { id: true },
  });

  if (found.length !== uniqueIds.length) {
    throw new AppError(
      400,
      "INVALID_CATEGORIES",
      "One or more categoryIds are invalid or do not belong to video categories."
    );
  }

  return uniqueIds;
}

export const videoService = {
  async listPublishedVideos(options: ListPublicVideosOptions) {
    const where: Prisma.VideoWhereInput = {
      status: "published",
      deletedAt: null,
      ...(options.category
        ? {
            categories: {
              some: {
                category: {
                  slug: options.category,
                  contentType: "video",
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
      prisma.video.count({ where }),
      prisma.video.findMany({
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
          youtubeVideoId: true,
          thumbnailUrl: true,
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

  async getPublishedVideoBySlug(slug: string) {
    const video = await prisma.video.findFirst({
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
        youtubeVideoId: true,
        thumbnailUrl: true,
        publishedAt: true,
        updatedAt: true,
        uploader: {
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

    if (!video) {
      throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
    }

    return video;
  },

  async listAdminVideos(options: ListAdminVideosOptions) {
    const deletedFilter: Prisma.VideoWhereInput =
      options.deletedView === "archived"
        ? { deletedAt: { not: null } }
        : options.deletedView === "all"
          ? {}
          : { deletedAt: null };

    const where: Prisma.VideoWhereInput = {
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
              { youtubeVideoId: { contains: options.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.video.count({ where }),
      prisma.video.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (options.page - 1) * options.limit,
        take: options.limit,
        include: videoInclude,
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

  async getAdminVideoById(id: string) {
    const video = await prisma.video.findUnique({
      where: { id },
      include: videoInclude,
    });

    if (!video) {
      throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
    }

    return video;
  },

  async createVideo(input: CreateVideoInput, uploadedBy: string) {
    try {
      return await prisma.$transaction(async (tx) => {
        const validCategoryIds = await assertValidVideoCategoryIds(
          tx,
          input.categoryIds
        );

        return tx.video.create({
          data: {
            title: input.title,
            slug: input.slug,
            description: input.description ?? null,
            youtubeVideoId: input.youtubeVideoId,
            thumbnailUrl: input.thumbnailUrl ?? null,
            status: "draft",
            uploadedBy,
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
          include: videoInclude,
        });
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique:
          "A video with this slug or YouTube video ID already exists.",
      });
    }
  },

  async updateVideo(id: string, input: UpdateVideoInput) {
    try {
      return await prisma.$transaction(async (tx) => {
        const existing = await tx.video.findUnique({ where: { id } });
        if (!existing) {
          throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
        }

        const validCategoryIds =
          input.categoryIds !== undefined
            ? await assertValidVideoCategoryIds(tx, input.categoryIds)
            : undefined;

        if (validCategoryIds !== undefined) {
          await tx.videoCategory.deleteMany({ where: { videoId: id } });
          if (validCategoryIds.length > 0) {
            await tx.videoCategory.createMany({
              data: validCategoryIds.map((categoryId) => ({
                videoId: id,
                categoryId,
              })),
            });
          }
        }

        return tx.video.update({
          where: { id },
          data: {
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.slug !== undefined ? { slug: input.slug } : {}),
            ...(input.description !== undefined
              ? { description: input.description }
              : {}),
            ...(input.youtubeVideoId !== undefined
              ? { youtubeVideoId: input.youtubeVideoId }
              : {}),
            ...(input.thumbnailUrl !== undefined
              ? { thumbnailUrl: input.thumbnailUrl }
              : {}),
          },
          include: videoInclude,
        });
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique:
          "A video with this slug or YouTube video ID already exists.",
        notFound: "Video not found.",
      });
    }
  },

  async publishVideo(id: string) {
    const existing = await prisma.video.findUnique({
      where: { id },
      include: videoInclude,
    });
    if (!existing) {
      throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
    }

    if (existing.title.trim().length < 3) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_ERROR",
        "Video must have a valid title before publishing."
      );
    }

    if (existing.deletedAt) {
      throw new AppError(
        409,
        "VIDEO_ARCHIVED",
        "Restore this archived video before publishing."
      );
    }

    if (!extractYouTubeVideoId(existing.youtubeVideoId)) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_ERROR",
        "Video must have a valid YouTube video ID before publishing."
      );
    }

    if (existing.categories.length === 0) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_ERROR",
        "Assign at least one video category before publishing."
      );
    }

    return prisma.video.update({
      where: { id },
      data: {
        status: "published",
        publishedAt: existing.publishedAt ?? new Date(),
      },
      include: videoInclude,
    });
  },

  async unpublishVideo(id: string) {
    const existing = await prisma.video.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
    }

    return prisma.video.update({
      where: { id },
      data: {
        status: "draft",
      },
      include: videoInclude,
    });
  },

  async deleteVideo(id: string, actorId?: string) {
    const existing = await prisma.video.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
    }

    if (existing.deletedAt) {
      return existing;
    }

    return prisma.video.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedBy: actorId ?? null,
        status: "archived",
      },
      include: videoInclude,
    });
  },

  async restoreVideo(id: string) {
    const existing = await prisma.video.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
    }

    const restoredSlug = await resolveRestoredSlug(
      existing.slug,
      async (candidate) => {
        const conflict = await prisma.video.findFirst({
          where: { slug: candidate, id: { not: id } },
          select: { id: true },
        });
        return Boolean(conflict);
      }
    );

    return prisma.video.update({
      where: { id },
      data: {
        slug: restoredSlug,
        deletedAt: null,
        deletedBy: null,
        status: "draft",
      },
      include: videoInclude,
    });
  },

  async permanentDeleteVideo(id: string) {
    const existing = await prisma.video.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
    }
    if (!existing.deletedAt) {
      throw new AppError(
        409,
        "ARCHIVE_REQUIRED_BEFORE_PERMANENT_DELETE",
        "Move this video to archive before permanently deleting it."
      );
    }

    await prisma.video.delete({ where: { id } });
  },
};

export type VideoService = Omit<
  typeof videoService,
  "deleteVideo" | "restoreVideo" | "permanentDeleteVideo"
> & {
  deleteVideo: (id: string, actorId?: string) => Promise<unknown>;
  restoreVideo?: typeof videoService.restoreVideo;
  permanentDeleteVideo?: typeof videoService.permanentDeleteVideo;
};
