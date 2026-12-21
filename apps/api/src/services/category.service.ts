import type { ContentType } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/errorHandler";
import { mapPrismaError } from "../utils/prismaErrors";
import { MAX_CATEGORY_LIST_LIMIT } from "../validators/category.validators";

export interface ListCategoriesOptions {
  contentType?: ContentType;
  includeInactive?: boolean;
  limit?: number;
}

export interface CreateCategoryInput {
  name: string;
  slug: string;
  contentType: ContentType;
  description?: string | null;
  isActive?: boolean;
}

export interface UpdateCategoryInput {
  name?: string;
  slug?: string;
  description?: string | null;
}

export const categoryService = {
  async listCategories(options: ListCategoriesOptions = {}) {
    const take = Math.min(
      Math.max(options.limit ?? MAX_CATEGORY_LIST_LIMIT, 1),
      MAX_CATEGORY_LIST_LIMIT
    );
    return prisma.category.findMany({
      where: {
        ...(options.contentType ? { contentType: options.contentType } : {}),
        ...(options.includeInactive ? {} : { isActive: true }),
      },
      orderBy: [{ contentType: "asc" }, { name: "asc" }],
      take,
    });
  },

  async createCategory(input: CreateCategoryInput) {
    try {
      return await prisma.category.create({
        data: {
          name: input.name,
          slug: input.slug,
          contentType: input.contentType,
          description: input.description ?? null,
          isActive: input.isActive ?? true,
        },
      });
    } catch (error) {
      mapPrismaError(error, {
        unique:
          "A category with this slug already exists for this content type.",
      });
    }
  },

  async updateCategory(id: string, input: UpdateCategoryInput) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    }

    try {
      return await prisma.category.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.slug !== undefined ? { slug: input.slug } : {}),
          ...(input.description !== undefined
            ? { description: input.description }
            : {}),
        },
      });
    } catch (error) {
      mapPrismaError(error, {
        unique:
          "A category with this slug already exists for this content type.",
        notFound: "Category not found.",
      });
    }
  },

  async setCategoryStatus(id: string, isActive: boolean) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    }

    return prisma.category.update({
      where: { id },
      data: { isActive },
    });
  },

  async deleteCategory(id: string) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    }

    try {
      await prisma.category.delete({ where: { id } });
    } catch (error) {
      mapPrismaError(error, {
        foreignKey:
          "Cannot delete category because it is still referenced by existing content.",
        notFound: "Category not found.",
      });
    }
  },
};

export type CategoryService = typeof categoryService;
