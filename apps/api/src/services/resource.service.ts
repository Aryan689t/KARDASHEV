import type { Prisma, PublishStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/errorHandler";
import { mapPrismaError } from "../utils/prismaErrors";
import { isExternalUrl, storageService } from "./storage.service";

// Temporary sentinel satisfying PostgreSQL CHECK ("file_size" > 0) for external URLs
// until Supabase Storage binary uploads are introduced. Never exposed as a real size.
const EXTERNAL_URL_SENTINEL_SIZE = BigInt(1);

export interface ListPublicResourcesOptions {
  page: number;
  limit: number;
  category?: string;
  fileType?: string;
  q?: string;
  sort: "latest" | "older";
}

export interface ListAdminResourcesOptions {
  page: number;
  limit: number;
  status?: PublishStatus;
  categoryId?: string;
  fileType?: string;
  q?: string;
}

export interface CreateResourceInput {
  title: string;
  slug: string;
  description?: string | null;
  filePath: string;
  fileName?: string;
  fileType: "text/uri-list" | "application/pdf";
  fileSize?: number;
  categoryIds: string[];
}

export interface UpdateResourceInput {
  title?: string;
  slug?: string;
  description?: string | null;
  filePath?: string;
  fileName?: string;
  fileType?: "text/uri-list" | "application/pdf";
  fileSize?: number;
  categoryIds?: string[];
}

const resourceInclude = {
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
} satisfies Prisma.ResourceInclude;

function serializeResource<
  T extends {
    filePath: string;
    fileSize: bigint;
    fileType: string;
  },
>(
  resource: T
): Omit<T, "fileSize"> & {
  fileSize: number | null;
  isExternalLink: boolean;
  downloadUrl: string | null;
} {
  const isExternalSentinel =
    resource.fileType === "text/uri-list" ||
    resource.fileSize <= EXTERNAL_URL_SENTINEL_SIZE;

  const { fileSize: _rawSize, ...rest } = resource;
  void _rawSize;

  return {
    ...rest,
    fileSize: isExternalSentinel ? null : Number(resource.fileSize),
    isExternalLink: resource.fileType === "text/uri-list",
    downloadUrl: storageService.resolvePublicUrl(resource.filePath),
  };
}

function deriveFileName(filePath: string, provided?: string): string {
  if (provided && provided.trim().length > 0) {
    return provided.trim().slice(0, 255);
  }
  try {
    const url = new URL(filePath);
    const lastSegment = url.pathname.split("/").filter(Boolean).pop();
    if (lastSegment) {
      return decodeURIComponent(lastSegment).slice(0, 255);
    }
    return url.hostname.slice(0, 255);
  } catch {
    return "external-resource";
  }
}

async function assertValidResourceCategoryIds(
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
      contentType: "resource",
    },
    select: { id: true },
  });

  if (found.length !== uniqueIds.length) {
    throw new AppError(
      400,
      "INVALID_CATEGORIES",
      "One or more categoryIds are invalid or do not belong to resource categories."
    );
  }

  return uniqueIds;
}

export const resourceService = {
  async listPublishedResources(options: ListPublicResourcesOptions) {
    const where: Prisma.ResourceWhereInput = {
      status: "published",
      ...(options.fileType ? { fileType: options.fileType } : {}),
      ...(options.category
        ? {
            categories: {
              some: {
                category: {
                  slug: options.category,
                  contentType: "resource",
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

    const [total, rawItems] = await Promise.all([
      prisma.resource.count({ where }),
      prisma.resource.findMany({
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
          filePath: true,
          fileName: true,
          fileType: true,
          fileSize: true,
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
      items: rawItems.map((item) => serializeResource(item)),
      pagination: {
        page: options.page,
        limit: options.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / options.limit)),
      },
    };
  },

  async getPublishedResourceBySlug(slug: string) {
    const resource = await prisma.resource.findFirst({
      where: {
        slug,
        status: "published",
      },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        filePath: true,
        fileName: true,
        fileType: true,
        fileSize: true,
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

    if (!resource) {
      throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
    }

    return serializeResource(resource);
  },

  async listAdminResources(options: ListAdminResourcesOptions) {
    const where: Prisma.ResourceWhereInput = {
      ...(options.status ? { status: options.status } : {}),
      ...(options.fileType ? { fileType: options.fileType } : {}),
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

    const [total, rawItems] = await Promise.all([
      prisma.resource.count({ where }),
      prisma.resource.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (options.page - 1) * options.limit,
        take: options.limit,
        include: resourceInclude,
      }),
    ]);

    return {
      items: rawItems.map((item) => serializeResource(item)),
      pagination: {
        page: options.page,
        limit: options.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / options.limit)),
      },
    };
  },

  async getAdminResourceById(id: string) {
    const resource = await prisma.resource.findUnique({
      where: { id },
      include: resourceInclude,
    });

    if (!resource) {
      throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
    }

    return serializeResource(resource);
  },

  async createResource(input: CreateResourceInput, uploadedBy: string) {
    try {
      const created = await prisma.$transaction(async (tx) => {
        const validCategoryIds = await assertValidResourceCategoryIds(
          tx,
          input.categoryIds
        );

        return tx.resource.create({
          data: {
            title: input.title,
            slug: input.slug,
            description: input.description ?? null,
            filePath: input.filePath,
            fileName: deriveFileName(input.filePath, input.fileName),
            fileType: input.fileType,
            fileSize:
              input.fileSize && !isExternalUrl(input.filePath)
                ? BigInt(input.fileSize)
                : EXTERNAL_URL_SENTINEL_SIZE,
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
          include: resourceInclude,
        });
      });

      return serializeResource(created);
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique: "A resource with this slug already exists.",
      });
    }
  },

  async updateResource(id: string, input: UpdateResourceInput) {
    try {
      let replacedStoragePath: string | null = null;

      const updated = await prisma.$transaction(async (tx) => {
        const existing = await tx.resource.findUnique({ where: { id } });
        if (!existing) {
          throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
        }

        if (
          input.filePath !== undefined &&
          input.filePath !== existing.filePath &&
          !isExternalUrl(existing.filePath)
        ) {
          replacedStoragePath = existing.filePath;
        }

        const validCategoryIds =
          input.categoryIds !== undefined
            ? await assertValidResourceCategoryIds(tx, input.categoryIds)
            : undefined;

        if (validCategoryIds !== undefined) {
          await tx.resourceCategory.deleteMany({ where: { resourceId: id } });
          if (validCategoryIds.length > 0) {
            await tx.resourceCategory.createMany({
              data: validCategoryIds.map((categoryId) => ({
                resourceId: id,
                categoryId,
              })),
            });
          }
        }

        return tx.resource.update({
          where: { id },
          data: {
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.slug !== undefined ? { slug: input.slug } : {}),
            ...(input.description !== undefined
              ? { description: input.description }
              : {}),
            ...(input.filePath !== undefined
              ? { filePath: input.filePath }
              : {}),
            ...(input.fileName !== undefined
              ? { fileName: input.fileName }
              : {}),
            ...(input.fileType !== undefined
              ? { fileType: input.fileType }
              : {}),
            ...(input.fileSize !== undefined
              ? { fileSize: BigInt(input.fileSize) }
              : input.filePath !== undefined && isExternalUrl(input.filePath)
                ? { fileSize: EXTERNAL_URL_SENTINEL_SIZE }
                : {}),
          },
          include: resourceInclude,
        });
      });

      if (replacedStoragePath) {
        await storageService.removeStoredFile(replacedStoragePath);
      }

      return serializeResource(updated);
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapPrismaError(error, {
        unique: "A resource with this slug already exists.",
        notFound: "Resource not found.",
      });
    }
  },

  async publishResource(id: string) {
    const existing = await prisma.resource.findUnique({
      where: { id },
      include: resourceInclude,
    });
    if (!existing) {
      throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
    }

    if (existing.title.trim().length < 3) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_ERROR",
        "Resource must have a valid title before publishing."
      );
    }

    if (existing.categories.length === 0) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_ERROR",
        "Assign at least one category before publishing."
      );
    }

    if (!existing.filePath || existing.filePath.trim().length === 0) {
      throw new AppError(
        400,
        "PUBLISH_VALIDATION_ERROR",
        "Resource must have a valid URL before publishing."
      );
    }

    const updated = await prisma.resource.update({
      where: { id },
      data: {
        status: "published",
        publishedAt: existing.publishedAt ?? new Date(),
      },
      include: resourceInclude,
    });

    return serializeResource(updated);
  },

  async unpublishResource(id: string) {
    const existing = await prisma.resource.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
    }

    const updated = await prisma.resource.update({
      where: { id },
      data: {
        status: "draft",
      },
      include: resourceInclude,
    });

    return serializeResource(updated);
  },

  async deleteResource(id: string) {
    const existing = await prisma.resource.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
    }

    await prisma.resource.delete({ where: { id } });
    await storageService.removeStoredFile(existing.filePath);
  },
};

export type ResourceService = typeof resourceService;
