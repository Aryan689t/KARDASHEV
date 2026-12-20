import { PublishStatus } from "@prisma/client";
import { z } from "zod";
import { deletedViewSchema, paginationQuerySchema, slugSchema } from "./common.validators";

const ALLOWED_TIPTAP_NODES = new Set([
  "doc",
  "paragraph",
  "heading",
  "text",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "codeBlock",
  "horizontalRule",
  "hardBreak",
  "image",
  "table",
  "tableRow",
  "tableHeader",
  "tableCell",
]);

interface TiptapNode {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  content?: TiptapNode[];
}

const tiptapMarkSchema = z.object({
  type: z.enum(["bold", "italic", "underline", "strike", "code", "link"]),
  attrs: z.record(z.unknown()).optional(),
});

const tiptapNodeSchema: z.ZodType<TiptapNode> = z.lazy(() =>
  z.object({
    type: z
      .string()
      .refine((t) => ALLOWED_TIPTAP_NODES.has(t), "Unsupported rich-text node."),
    text: z.string().optional(),
    attrs: z.record(z.unknown()).optional(),
    marks: z.array(tiptapMarkSchema).optional(),
    content: z.array(tiptapNodeSchema).optional(),
  })
);

export const tiptapDocumentSchema = z.object({
  type: z.literal("doc"),
  content: z
    .array(tiptapNodeSchema)
    .min(1, "Article content must contain at least one content block."),
});

export function hasMeaningfulTiptapContent(doc: unknown): boolean {
  if (!doc || typeof doc !== "object") return false;
  const node = doc as {
    type?: unknown;
    text?: unknown;
    attrs?: { src?: unknown };
    content?: unknown[];
  };
  if (typeof node.text === "string" && node.text.trim().length > 0) {
    return true;
  }
  if (
    node.type === "image" &&
    typeof node.attrs?.src === "string" &&
    node.attrs.src.trim().length > 0
  ) {
    return true;
  }
  if (Array.isArray(node.content)) {
    return node.content.some((child) => hasMeaningfulTiptapContent(child));
  }
  return false;
}

export const listPublicArticlesQuerySchema = paginationQuerySchema.extend({
  category: slugSchema.optional(),
  q: z.string().trim().max(200).optional(),
  sort: z.enum(["latest", "older"]).default("latest"),
});

export const listAdminArticlesQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(PublishStatus).optional(),
  categoryId: z.string().uuid("categoryId must be a valid UUID.").optional(),
  q: z.string().trim().max(200).optional(),
  deletedView: deletedViewSchema.optional(),
});

export const createArticleBodySchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Article title must be at least 3 characters.")
    .max(255, "Article title must be at most 255 characters."),
  slug: slugSchema,
  excerpt: z.string().trim().max(1000).optional().nullable(),
  content: tiptapDocumentSchema,
  featuredImageUrl: z
    .string()
    .trim()
    .url("featuredImageUrl must be a valid URL.")
    .optional()
    .nullable(),
  categoryIds: z
    .array(z.string().uuid("Each categoryId must be a valid UUID."))
    .max(10)
    .optional()
    .default([]),
});

export const updateArticleBodySchema = z
  .object({
    title: z.string().trim().min(3).max(255).optional(),
    slug: slugSchema.optional(),
    excerpt: z.string().trim().max(1000).optional().nullable(),
    content: tiptapDocumentSchema.optional(),
    featuredImageUrl: z
      .string()
      .trim()
      .url("featuredImageUrl must be a valid URL.")
      .optional()
      .nullable(),
    categoryIds: z
      .array(z.string().uuid("Each categoryId must be a valid UUID."))
      .max(10)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });
