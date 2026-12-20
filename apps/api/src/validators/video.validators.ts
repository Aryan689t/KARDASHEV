import { PublishStatus } from "@prisma/client";
import { z } from "zod";
import { deletedViewSchema, paginationQuerySchema, slugSchema } from "./common.validators";

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
  "youtube-nocookie.com",
]);

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return null;
  }

  if (!ALLOWED_YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) {
    return null;
  }

  let candidate: string | null = null;
  if (url.hostname.toLowerCase() === "youtu.be") {
    candidate = url.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (url.pathname === "/watch") {
    candidate = url.searchParams.get("v");
  } else {
    const parts = url.pathname.split("/").filter(Boolean);
    if (
      parts.length >= 2 &&
      (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live")
    ) {
      candidate = parts[1];
    }
  }

  if (candidate && YOUTUBE_ID_REGEX.test(candidate)) {
    return candidate;
  }

  return null;
}

const youtubeIdOrUrlSchema = z
  .string()
  .trim()
  .min(11, "Provide a valid 11-character YouTube video ID or YouTube URL.")
  .transform((val, ctx) => {
    const extracted = extractYouTubeVideoId(val);
    if (!extracted) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Invalid YouTube video ID or unsupported URL. Only youtube.com and youtu.be links or 11-character IDs are allowed.",
      });
      return z.NEVER;
    }
    return extracted;
  });

const safeThumbnailUrlSchema = z
  .string()
  .trim()
  .url("thumbnailUrl must be a valid URL.")
  .refine(
    (val) => val.startsWith("https://") || val.startsWith("http://"),
    "thumbnailUrl must start with https:// or http://."
  );

export const listPublicVideosQuerySchema = paginationQuerySchema.extend({
  category: slugSchema.optional(),
  q: z.string().trim().max(200).optional(),
  sort: z.enum(["latest", "older"]).default("latest"),
});

export const listAdminVideosQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(PublishStatus).optional(),
  categoryId: z.string().uuid("categoryId must be a valid UUID.").optional(),
  q: z.string().trim().max(200).optional(),
  deletedView: deletedViewSchema.optional(),
});

export const createVideoBodySchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Video title must be at least 3 characters.")
    .max(255, "Video title must be at most 255 characters."),
  slug: slugSchema,
  description: z.string().trim().max(3000).optional().nullable(),
  youtubeVideoId: youtubeIdOrUrlSchema,
  thumbnailUrl: safeThumbnailUrlSchema.optional().nullable(),
  categoryIds: z
    .array(z.string().uuid("Each categoryId must be a valid UUID."))
    .max(10)
    .optional()
    .default([]),
});

export const updateVideoBodySchema = z
  .object({
    title: z.string().trim().min(3).max(255).optional(),
    slug: slugSchema.optional(),
    description: z.string().trim().max(3000).optional().nullable(),
    youtubeVideoId: youtubeIdOrUrlSchema.optional(),
    thumbnailUrl: safeThumbnailUrlSchema.optional().nullable(),
    categoryIds: z
      .array(z.string().uuid("Each categoryId must be a valid UUID."))
      .max(10)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });
