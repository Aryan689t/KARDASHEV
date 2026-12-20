import { PublishStatus } from "@prisma/client";
import { z } from "zod";
import {
  isExternalUrl,
  isSafeStoragePath,
  MAX_PDF_UPLOAD_BYTES,
} from "../services/storage.service";
import { deletedViewSchema, paginationQuerySchema, slugSchema } from "./common.validators";

export const ALLOWED_RESOURCE_FILE_TYPES = [
  "text/uri-list",
  "application/pdf",
] as const;

const resourceFilePathSchema = z
  .string()
  .trim()
  .min(1, "Resource URL or storage path is required.")
  .refine(
    (val) => {
      if (isExternalUrl(val)) {
        return z.string().url().safeParse(val).success;
      }
      return isSafeStoragePath(val);
    },
    "Resource path must be a valid http(s) URL or a safe PDF storage path."
  );

export const restoreResourceVersionParamsSchema = z.object({
  id: z.string().uuid("Invalid resource ID."),
  versionId: z.string().uuid("Invalid version ID."),
});

export const listPublicResourcesQuerySchema = paginationQuerySchema.extend({
  category: slugSchema.optional(),
  fileType: z.enum(ALLOWED_RESOURCE_FILE_TYPES).optional(),
  q: z.string().trim().max(200).optional(),
  sort: z.enum(["latest", "older"]).default("latest"),
});

export const listAdminResourcesQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(PublishStatus).optional(),
  categoryId: z.string().uuid("categoryId must be a valid UUID.").optional(),
  fileType: z.enum(ALLOWED_RESOURCE_FILE_TYPES).optional(),
  q: z.string().trim().max(200).optional(),
  deletedView: deletedViewSchema.optional(),
});

export const createResourceBodySchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Resource title must be at least 3 characters.")
    .max(255, "Resource title must be at most 255 characters."),
  slug: slugSchema,
  description: z.string().trim().max(2000).optional().nullable(),
  filePath: resourceFilePathSchema,
  fileName: z
    .string()
    .trim()
    .min(1, "Resource label or file name is required.")
    .max(255, "File name must be at most 255 characters.")
    .optional(),
  fileType: z.enum(ALLOWED_RESOURCE_FILE_TYPES).default("text/uri-list"),
  fileSize: z
    .number()
    .int()
    .positive()
    .max(MAX_PDF_UPLOAD_BYTES)
    .optional(),
  sha256Checksum: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, "sha256Checksum must be a 64-character hex string.")
    .optional(),
  categoryIds: z
    .array(z.string().uuid("Each categoryId must be a valid UUID."))
    .max(10)
    .optional()
    .default([]),
});

export const updateResourceBodySchema = z
  .object({
    title: z.string().trim().min(3).max(255).optional(),
    slug: slugSchema.optional(),
    description: z.string().trim().max(2000).optional().nullable(),
    filePath: resourceFilePathSchema.optional(),
    fileName: z.string().trim().min(1).max(255).optional(),
    fileType: z.enum(ALLOWED_RESOURCE_FILE_TYPES).optional(),
    fileSize: z
      .number()
      .int()
      .positive()
      .max(MAX_PDF_UPLOAD_BYTES)
      .optional(),
    sha256Checksum: z
      .string()
      .trim()
      .regex(/^[a-f0-9]{64}$/i, "sha256Checksum must be a 64-character hex string.")
      .optional(),
    categoryIds: z
      .array(z.string().uuid("Each categoryId must be a valid UUID."))
      .max(10)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });
