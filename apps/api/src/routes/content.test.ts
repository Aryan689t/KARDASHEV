import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { describe, it } from "node:test";
import type { ContentType, PublishStatus } from "@prisma/client";
import express from "express";
import request from "supertest";
import {
  createAuthenticateMiddleware,
  type AuthDependencies,
} from "../middleware/authenticate";
import { AppError, errorHandler } from "../middleware/errorHandler";
import { notFoundHandler } from "../middleware/notFoundHandler";
import type {
  ArticleService,
  CreateArticleInput,
  ListAdminArticlesOptions,
  ListPublicArticlesOptions,
  UpdateArticleInput,
} from "../services/article.service";
import type {
  CategoryService,
  CreateCategoryInput,
  ListCategoriesOptions,
  UpdateCategoryInput,
} from "../services/category.service";
import { createArticleRouter } from "./article.routes";
import { createCategoryRouter } from "./category.routes";

interface StoredCategory {
  id: string;
  name: string;
  slug: string;
  contentType: ContentType;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: unknown;
  featuredImageUrl: string | null;
  status: PublishStatus;
  authorId: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  categoryIds: string[];
}

function createInMemoryTestApp() {
  const categories: StoredCategory[] = [];
  const articles: StoredArticle[] = [];

  const authDeps: AuthDependencies = {
    async verifyToken(token) {
      if (token === "educator-token") {
        return { id: "11111111-1111-4111-8111-111111111111" };
      }
      if (token === "inactive-token") {
        return { id: "22222222-2222-4222-8222-222222222222" };
      }
      return null;
    },
    async findProfile(userId) {
      if (userId === "11111111-1111-4111-8111-111111111111") {
        return {
          id: userId,
          fullName: "Satender Sir",
          role: "educator",
          isActive: true,
        };
      }
      if (userId === "22222222-2222-4222-8222-222222222222") {
        return {
          id: userId,
          fullName: "Inactive User",
          role: "educator",
          isActive: false,
        };
      }
      return null;
    },
  };

  const mockCategoryService: CategoryService = {
    async listCategories(options: ListCategoriesOptions = {}) {
      return categories.filter((c) => {
        if (options.contentType && c.contentType !== options.contentType) {
          return false;
        }
        if (!options.includeInactive && !c.isActive) return false;
        return true;
      });
    },
    async createCategory(input: CreateCategoryInput) {
      const duplicate = categories.find(
        (c) => c.contentType === input.contentType && c.slug === input.slug
      );
      if (duplicate) {
        throw new AppError(
          409,
          "CONFLICT",
          "A category with this slug already exists for this content type."
        );
      }
      const created: StoredCategory = {
        id: randomUUID(),
        name: input.name,
        slug: input.slug,
        contentType: input.contentType,
        description: input.description ?? null,
        isActive: input.isActive ?? true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      categories.push(created);
      return created;
    },
    async updateCategory(id: string, input: UpdateCategoryInput) {
      const target = categories.find((c) => c.id === id);
      if (!target) {
        throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
      }
      if (input.slug) {
        const dup = categories.find(
          (c) =>
            c.id !== id &&
            c.contentType === target.contentType &&
            c.slug === input.slug
        );
        if (dup) {
          throw new AppError(409, "CONFLICT", "Duplicate slug.");
        }
        target.slug = input.slug;
      }
      if (input.name !== undefined) target.name = input.name;
      if (input.description !== undefined) {
        target.description = input.description;
      }
      target.updatedAt = new Date();
      return target;
    },
    async setCategoryStatus(id: string, isActive: boolean) {
      const target = categories.find((c) => c.id === id);
      if (!target) {
        throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
      }
      target.isActive = isActive;
      target.updatedAt = new Date();
      return target;
    },
    async deleteCategory(id: string) {
      const idx = categories.findIndex((c) => c.id === id);
      if (idx === -1) {
        throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
      }
      const isReferenced = articles.some((a) => a.categoryIds.includes(id));
      if (isReferenced) {
        throw new AppError(
          409,
          "REFERENCE_CONFLICT",
          "Cannot delete category because it is still referenced."
        );
      }
      categories.splice(idx, 1);
    },
  };

  function formatArticle(a: StoredArticle) {
    return {
      ...a,
      author: { id: a.authorId, fullName: "Satender Sir" },
      categories: a.categoryIds
        .map((cid) => categories.find((c) => c.id === cid))
        .filter((c): c is StoredCategory => Boolean(c))
        .map((c) => ({
          category: { id: c.id, name: c.name, slug: c.slug, isActive: c.isActive },
        })),
    };
  }

  const mockArticleService: ArticleService = {
    async listPublishedArticles(options: ListPublicArticlesOptions) {
      const filtered = articles
        .filter((a) => a.status === "published")
        .filter((a) => {
          if (!options.category) return true;
          return a.categoryIds.some((cid) => {
            const cat = categories.find((c) => c.id === cid);
            return cat && cat.isActive && cat.slug === options.category;
          });
        })
        .filter((a) => {
          if (!options.q) return true;
          return a.title.toLowerCase().includes(options.q.toLowerCase());
        });

      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      const items = filtered
        .slice(start, start + options.limit)
        .map((a) => ({
          id: a.id,
          title: a.title,
          slug: a.slug,
          excerpt: a.excerpt,
          featuredImageUrl: a.featuredImageUrl,
          publishedAt: a.publishedAt,
          categories: formatArticle(a).categories,
        }));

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
    async getPublishedArticleBySlug(slug: string) {
      const found = articles.find(
        (a) => a.slug === slug && a.status === "published"
      );
      if (!found) {
        throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
      }
      const formatted = formatArticle(found);
      return {
        id: formatted.id,
        title: formatted.title,
        slug: formatted.slug,
        excerpt: formatted.excerpt,
        content: formatted.content as never,
        featuredImageUrl: formatted.featuredImageUrl,
        publishedAt: formatted.publishedAt,
        updatedAt: formatted.updatedAt,
        author: formatted.author,
        categories: formatted.categories,
      };
    },
    async listAdminArticles(options: ListAdminArticlesOptions) {
      const filtered = articles.filter((a) =>
        options.status ? a.status === options.status : true
      );
      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      const items = filtered
        .slice(start, start + options.limit)
        .map((a) => formatArticle(a) as never);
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
    async getAdminArticleById(id: string) {
      const found = articles.find((a) => a.id === id);
      if (!found) {
        throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
      }
      return formatArticle(found) as never;
    },
    async createArticle(input: CreateArticleInput, authorId: string) {
      if (articles.some((a) => a.slug === input.slug)) {
        throw new AppError(
          409,
          "CONFLICT",
          "An article with this slug already exists."
        );
      }
      for (const cid of input.categoryIds) {
        const cat = categories.find(
          (c) => c.id === cid && c.contentType === "article"
        );
        if (!cat) {
          throw new AppError(
            400,
            "INVALID_CATEGORIES",
            "Invalid article categoryId."
          );
        }
      }
      const created: StoredArticle = {
        id: randomUUID(),
        title: input.title,
        slug: input.slug,
        excerpt: input.excerpt ?? null,
        content: input.content,
        featuredImageUrl: input.featuredImageUrl ?? null,
        status: "draft",
        authorId,
        publishedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        categoryIds: [...new Set(input.categoryIds)],
      };
      articles.push(created);
      return formatArticle(created) as never;
    },
    async updateArticle(id: string, input: UpdateArticleInput) {
      const target = articles.find((a) => a.id === id);
      if (!target) {
        throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
      }
      if (input.slug && articles.some((a) => a.id !== id && a.slug === input.slug)) {
        throw new AppError(409, "CONFLICT", "Duplicate slug.");
      }
      if (input.categoryIds !== undefined) {
        for (const cid of input.categoryIds) {
          const cat = categories.find(
            (c) => c.id === cid && c.contentType === "article"
          );
          if (!cat) {
            throw new AppError(
              400,
              "INVALID_CATEGORIES",
              "Invalid article categoryId."
            );
          }
        }
        target.categoryIds = [...new Set(input.categoryIds)];
      }
      if (input.title !== undefined) target.title = input.title;
      if (input.slug !== undefined) target.slug = input.slug;
      if (input.excerpt !== undefined) target.excerpt = input.excerpt;
      if (input.content !== undefined) target.content = input.content;
      target.updatedAt = new Date();
      return formatArticle(target) as never;
    },
    async publishArticle(id: string) {
      const target = articles.find((a) => a.id === id);
      if (!target) {
        throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
      }
      if (target.categoryIds.length === 0) {
        throw new AppError(
          400,
          "PUBLISH_VALIDATION_ERROR",
          "Assign at least one category before publishing."
        );
      }
      target.status = "published";
      target.publishedAt = target.publishedAt ?? new Date();
      return formatArticle(target) as never;
    },
    async unpublishArticle(id: string) {
      const target = articles.find((a) => a.id === id);
      if (!target) {
        throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
      }
      target.status = "draft";
      return formatArticle(target) as never;
    },
    async archiveArticle(id: string) {
      const target = articles.find((a) => a.id === id);
      if (!target) {
        throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
      }
      target.status = "archived";
      return formatArticle(target) as never;
    },
    async deleteArticle(id: string) {
      const idx = articles.findIndex((a) => a.id === id);
      if (idx === -1) {
        throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
      }
      articles.splice(idx, 1);
    },
  };

  const app = express();
  app.use(express.json());
  const auth = createAuthenticateMiddleware(authDeps);
  app.use("/api/v1/categories", createCategoryRouter(mockCategoryService, auth));
  app.use("/api/v1/articles", createArticleRouter(mockArticleService, auth));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

const VALID_TIPTAP_DOC = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Editorial analysis content." }],
    },
  ],
};

describe("Categories and Current Affairs Articles API", () => {
  const app = createInMemoryTestApp();
  let articleCategoryId = "";
  let videoCategoryId = "";
  let createdArticleId = "";

  it("rejects unauthenticated category creation (401)", async () => {
    const res = await request(app).post("/api/v1/categories").send({
      name: "Economy",
      slug: "economy",
      contentType: "article",
    });
    assert.equal(res.status, 401);
  });

  it("rejects inactive admin profile (403)", async () => {
    const res = await request(app)
      .post("/api/v1/categories")
      .set("Authorization", "Bearer inactive-token")
      .send({
        name: "Economy",
        slug: "economy",
        contentType: "article",
      });
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, "ACCOUNT_INACTIVE");
  });

  it("creates categories and prevents duplicate slugs per contentType (409)", async () => {
    const res1 = await request(app)
      .post("/api/v1/categories")
      .set("Authorization", "Bearer educator-token")
      .send({
        name: "Economy",
        slug: "economy",
        contentType: "article",
      });
    assert.equal(res1.status, 201);
    articleCategoryId = res1.body.data.id;

    // Duplicate slug within same contentType -> 409
    const dupRes = await request(app)
      .post("/api/v1/categories")
      .set("Authorization", "Bearer educator-token")
      .send({
        name: "Economy Duplicate",
        slug: "economy",
        contentType: "article",
      });
    assert.equal(dupRes.status, 409);

    // Same slug under a different contentType -> 201
    const diffTypeRes = await request(app)
      .post("/api/v1/categories")
      .set("Authorization", "Bearer educator-token")
      .send({
        name: "Economy Videos",
        slug: "economy",
        contentType: "video",
      });
    assert.equal(diffTypeRes.status, 201);
    videoCategoryId = diffTypeRes.body.data.id;
  });

  it("rejects invalid rich-text JSON payloads (400)", async () => {
    const res = await request(app)
      .post("/api/v1/articles/admin")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Invalid Rich Text Article",
        slug: "invalid-rich-text",
        content: { type: "invalid", content: [] },
      });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  });

  it("rejects assigning non-article categoryIds to an article (400)", async () => {
    const res = await request(app)
      .post("/api/v1/articles/admin")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Wrong Category Type",
        slug: "wrong-category-type",
        content: VALID_TIPTAP_DOC,
        categoryIds: [videoCategoryId],
      });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "INVALID_CATEGORIES");
  });

  it("creates article as draft deriving authorId from authenticated user", async () => {
    const res = await request(app)
      .post("/api/v1/articles/admin")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Critical Minerals Policy",
        slug: "critical-minerals-policy",
        excerpt: "Overview of mineral policy.",
        content: VALID_TIPTAP_DOC,
        categoryIds: [articleCategoryId],
        authorId: "99999999-9999-4999-8999-999999999999",
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, "draft");
    assert.equal(
      res.body.data.authorId,
      "11111111-1111-4111-8111-111111111111"
    );
    assert.equal(res.body.data.categories.length, 1);
    createdArticleId = res.body.data.id;
  });

  it("rejects duplicate article slugs (409)", async () => {
    const res = await request(app)
      .post("/api/v1/articles/admin")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Duplicate Slug Article",
        slug: "critical-minerals-policy",
        content: VALID_TIPTAP_DOC,
      });
    assert.equal(res.status, 409);
  });

  it("prevents deleting a category still referenced by an article (409)", async () => {
    const res = await request(app)
      .delete(`/api/v1/categories/${articleCategoryId}`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, "REFERENCE_CONFLICT");
  });

  it("hides draft articles from public endpoints", async () => {
    const listRes = await request(app).get("/api/v1/articles");
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.items.length, 0);

    const detailRes = await request(app).get(
      "/api/v1/articles/critical-minerals-policy"
    );
    assert.equal(detailRes.status, 404);
  });

  it("publishes article and exposes it on public endpoints with pagination", async () => {
    const pubRes = await request(app)
      .patch(`/api/v1/articles/admin/${createdArticleId}/publish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.body.data.status, "published");

    // Create & publish a second article to test pagination
    const secondCreate = await request(app)
      .post("/api/v1/articles/admin")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Federalism & Water Governance",
        slug: "federalism-water-governance",
        content: VALID_TIPTAP_DOC,
        categoryIds: [articleCategoryId],
      });
    await request(app)
      .patch(`/api/v1/articles/admin/${secondCreate.body.data.id}/publish`)
      .set("Authorization", "Bearer educator-token");

    const page1 = await request(app).get("/api/v1/articles?page=1&limit=1");
    assert.equal(page1.status, 200);
    assert.equal(page1.body.data.items.length, 1);
    assert.equal(page1.body.data.pagination.total, 2);
    assert.equal(page1.body.data.pagination.totalPages, 2);

    const detailRes = await request(app).get(
      "/api/v1/articles/critical-minerals-policy"
    );
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.slug, "critical-minerals-policy");
  });

  it("archives and unpublishes article, hiding it from public endpoints while preserving content", async () => {
    const unpubRes = await request(app)
      .patch(`/api/v1/articles/${createdArticleId}/unpublish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(unpubRes.status, 200);
    assert.equal(unpubRes.body.data.status, "draft");
    assert.equal(unpubRes.body.data.title, "Critical Minerals Policy");

    const archRes = await request(app)
      .patch(`/api/v1/articles/${createdArticleId}/archive`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(archRes.status, 200);
    assert.equal(archRes.body.data.status, "archived");

    const detailRes = await request(app).get(
      "/api/v1/articles/critical-minerals-policy"
    );
    assert.equal(detailRes.status, 404);
  });
});
