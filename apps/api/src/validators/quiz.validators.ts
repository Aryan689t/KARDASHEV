import { PublishStatus } from "@prisma/client";
import { z } from "zod";
import { deletedViewSchema, paginationQuerySchema, slugSchema } from "./common.validators";

export const attemptIdParamSchema = z.object({
  attemptId: z.string().uuid("Invalid attempt ID format."),
});

export const listPublicQuizzesQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().min(1).max(120).optional(),
  q: z.string().trim().min(1).max(200).optional(),
});

export const listAdminQuizzesQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(PublishStatus).optional(),
  categoryId: z.string().uuid().optional(),
  q: z.string().trim().min(1).max(200).optional(),
  deletedView: deletedViewSchema.optional(),
});

export const quizQuestionInputSchema = z.object({
  questionId: z.string().uuid("Invalid questionId."),
  marksOverride: z.coerce
    .number()
    .min(0)
    .max(100)
    .nullable()
    .optional()
    .transform((val) => (val === undefined ? null : val)),
  negativeMarksOverride: z.coerce
    .number()
    .min(0)
    .max(100)
    .nullable()
    .optional()
    .transform((val) => (val === undefined ? null : val)),
});

export const createQuizBodySchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(255),
  slug: slugSchema,
  description: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  instructions: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  durationMinutes: z.coerce
    .number()
    .int("Duration must be a whole number of minutes.")
    .min(1, "Duration must be at least 1 minute.")
    .max(600, "Duration cannot exceed 600 minutes.")
    .nullable()
    .optional()
    .transform((val) => (val === undefined ? null : val)),
  categoryIds: z.array(z.string().uuid()).default([]),
  questions: z.array(quizQuestionInputSchema).default([]),
});

export const updateQuizBodySchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    slug: slugSchema.optional(),
    description: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((val) =>
        val === undefined ? undefined : val && val.length > 0 ? val : null
      ),
    instructions: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((val) =>
        val === undefined ? undefined : val && val.length > 0 ? val : null
      ),
    durationMinutes: z.coerce
      .number()
      .int()
      .min(1)
      .max(600)
      .nullable()
      .optional(),
    categoryIds: z.array(z.string().uuid()).optional(),
    questions: z.array(quizQuestionInputSchema).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

export const saveAttemptAnswerBodySchema = z.object({
  questionId: z.string().uuid("Invalid questionId."),
  selectedOptionId: z.string().uuid("Invalid selectedOptionId.").nullable(),
});
