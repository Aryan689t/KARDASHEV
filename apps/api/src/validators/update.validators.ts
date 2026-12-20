import { PublishStatus } from "@prisma/client";
import { z } from "zod";
import { deletedViewSchema, paginationQuerySchema, slugSchema } from "./common.validators";

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function parseOptionalDateInput(
  value: string | null | undefined,
  mode: "date" | "deadline"
): Date | null | "invalid" {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const iso =
      mode === "date"
        ? `${trimmed}T00:00:00.000Z`
        : `${trimmed}T23:59:59.999Z`;
    const parsed = new Date(iso);
    return Number.isNaN(parsed.getTime()) ? "invalid" : parsed;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? "invalid" : parsed;
}

const nullableOfficialUrlSchema = z
  .union([z.string().trim(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val.length === 0) return null;
    return val;
  })
  .refine((val) => val === undefined || val === null || isSafeHttpUrl(val), {
    message: "officialUrl must be a valid HTTP or HTTPS URL",
  });

function createNullableDateSchema(mode: "date" | "deadline") {
  return z
    .union([z.string().trim(), z.null()])
    .optional()
    .transform((val, ctx) => {
      if (val === undefined) return undefined;
      if (val === null || val.length === 0) return null;
      const parsed = parseOptionalDateInput(val, mode);
      if (parsed === "invalid") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Invalid ${mode === "date" ? "notificationDate" : "deadline"} value`,
        });
        return z.NEVER;
      }
      return parsed;
    });
}

export const listPublicUpdatesQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().min(1).max(120).optional(),
  q: z.string().trim().min(1).max(200).optional(),
  sort: z.enum(["latest", "older"]).default("latest"),
});

export const listAdminUpdatesQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(PublishStatus).optional(),
  categoryId: z.string().uuid().optional(),
  q: z.string().trim().min(1).max(200).optional(),
  deletedView: deletedViewSchema.optional(),
});

export const createUpdateBodySchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(255),
  slug: slugSchema,
  description: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  organization: z
    .string()
    .trim()
    .max(150)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  officialUrl: nullableOfficialUrlSchema,
  notificationDate: createNullableDateSchema("date"),
  deadline: createNullableDateSchema("deadline"),
  categoryIds: z.array(z.string().uuid()).default([]),
});

export const updateUpdateBodySchema = z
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
    organization: z
      .string()
      .trim()
      .max(150)
      .optional()
      .nullable()
      .transform((val) =>
        val === undefined ? undefined : val && val.length > 0 ? val : null
      ),
    officialUrl: nullableOfficialUrlSchema,
    notificationDate: createNullableDateSchema("date"),
    deadline: createNullableDateSchema("deadline"),
    categoryIds: z.array(z.string().uuid()).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });
