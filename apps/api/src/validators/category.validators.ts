import { ContentType } from "@prisma/client";
import { z } from "zod";
import { slugSchema } from "./common.validators";

export const contentTypeSchema = z.nativeEnum(ContentType);

export const MAX_CATEGORY_LIST_LIMIT = 100;

export const listCategoriesQuerySchema = z.object({
  contentType: contentTypeSchema.optional(),
  limit: z.coerce
    .number()
    .int("Limit must be an integer")
    .min(1, "Limit must be at least 1")
    .max(
      MAX_CATEGORY_LIST_LIMIT,
      `Limit must be at most ${MAX_CATEGORY_LIST_LIMIT}`
    )
    .optional(),
});

export const createCategoryBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(100, "Category name must be at most 100 characters."),
  slug: slugSchema.max(120, "Category slug must be at most 120 characters."),
  contentType: contentTypeSchema,
  description: z.string().trim().max(1000).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const updateCategoryBodySchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    slug: slugSchema.max(120).optional(),
    description: z.string().trim().max(1000).optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

export const updateCategoryStatusBodySchema = z.object({
  isActive: z.boolean(),
});
