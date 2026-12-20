import { PublishStatus, QuestionDifficulty } from "@prisma/client";
import { z } from "zod";
import { deletedViewSchema, paginationQuerySchema, slugSchema } from "./common.validators";

const questionOptionInputSchema = z.object({
  optionText: z
    .string()
    .trim()
    .min(1, "Option text cannot be empty.")
    .max(1000, "Option text is too long."),
  isCorrect: z.boolean(),
});

const fourOptionsSchema = z
  .array(questionOptionInputSchema)
  .length(4, "Exactly 4 options are required for an MCQ.")
  .refine((options) => options.filter((o) => o.isCorrect).length === 1, {
    message: "Exactly one option must be marked as correct.",
  });

export const listPublicQuestionsQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().min(1).max(120).optional(),
  difficulty: z.nativeEnum(QuestionDifficulty).optional(),
  q: z.string().trim().min(1).max(200).optional(),
});

export const listAdminQuestionsQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(PublishStatus).optional(),
  difficulty: z.nativeEnum(QuestionDifficulty).optional(),
  categoryId: z.string().uuid().optional(),
  q: z.string().trim().min(1).max(200).optional(),
  deletedView: deletedViewSchema.optional(),
});

export const createQuestionBodySchema = z.object({
  questionText: z.string().trim().min(1, "Question text is required."),
  slug: slugSchema,
  explanation: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  difficulty: z.nativeEnum(QuestionDifficulty).default("moderate"),
  topic: z
    .string()
    .trim()
    .max(150)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  marks: z.coerce.number().min(0).max(100).default(1),
  negativeMarks: z.coerce.number().min(0).max(100).default(0),
  categoryIds: z.array(z.string().uuid()).default([]),
  options: fourOptionsSchema,
});

export const updateQuestionBodySchema = z
  .object({
    questionText: z.string().trim().min(1).optional(),
    slug: slugSchema.optional(),
    explanation: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((val) =>
        val === undefined ? undefined : val && val.length > 0 ? val : null
      ),
    difficulty: z.nativeEnum(QuestionDifficulty).optional(),
    topic: z
      .string()
      .trim()
      .max(150)
      .optional()
      .nullable()
      .transform((val) =>
        val === undefined ? undefined : val && val.length > 0 ? val : null
      ),
    marks: z.coerce.number().min(0).max(100).optional(),
    negativeMarks: z.coerce.number().min(0).max(100).optional(),
    categoryIds: z.array(z.string().uuid()).optional(),
    options: fourOptionsSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

export const checkQuestionAnswerBodySchema = z.object({
  selectedOptionId: z.string().uuid("A valid option ID is required."),
});
