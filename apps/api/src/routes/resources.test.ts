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
  CreateResourceInput,
  ListAdminResourcesOptions,
  ListPublicResourcesOptions,
  ResourceService,
  UpdateResourceInput,
} from "../services/resource.service";
import { createResourceRouter } from "./resource.routes";

interface StoredResource {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  filePath: string;
  fileName: string;
  fileType: "text/uri-list" | "application/pdf";
  fileSize: null;
  isExternalLink: boolean;
  downloadUrl: string | null;
  status: PublishStatus;
  uploadedBy: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  categoryIds: string[];
}

function createInMemoryResourcesApp() {
  const categories = [
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      name: "Geography",
      slug: "geography",
      contentType: "resource" as ContentType,
      isActive: true,
    },
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      name: "Article Only",
      slug: "article-only",
      contentType: "article" as ContentType,
      isActive: true,
    },
  ];
  const resources: StoredResource[] = [];

  const authDeps: AuthDependencies = {
    async verifyToken(token) {
      if (token === "educator-token") {
        return { id: "11111111-1111-4111-8111-111111111111" };
      }
      if (token === "tech-token") {
        return { id: "33333333-3333-4333-8333-333333333333" };
      }
      return null;
    },
    async findProfile(userId) {
      if (userId === "11111111-1111-4111-8111-111111111111") {
        return {
          id: userId,
          fullName: "Satender",
          role: "educator",
          isActive: true,
        };
      }
      if (userId === "33333333-3333-4333-8333-333333333333") {
        return {
          id: userId,
          fullName: "Aryan",
          role: "technical_admin",
          isActive: true,
        };
      }
      return null;
    },
  };

  function formatResource(r: StoredResource) {
    return {
      ...r,
      uploader: { id: r.uploadedBy, fullName: "Satender" },
      categories: r.categoryIds
        .map((cid) => categories.find((c) => c.id === cid))
        .filter((c): c is (typeof categories)[number] => Boolean(c))
        .map((c) => ({
          category: { id: c.id, name: c.name, slug: c.slug, isActive: c.isActive },
        })),
    };
  }

  const mockResourceService: ResourceService = {
    async listPublishedResources(options: ListPublicResourcesOptions) {
      const filtered = resources
        .filter((r) => r.status === "published")
        .filter((r) =>
          options.fileType ? r.fileType === options.fileType : true
        )
        .filter((r) => {
          if (!options.category) return true;
          return r.categoryIds.some((cid) => {
            const cat = categories.find((c) => c.id === cid);
            return cat && cat.isActive && cat.slug === options.category;
          });
        })
        .filter((r) =>
          options.q
            ? r.title.toLowerCase().includes(options.q.toLowerCase())
            : true
        );

      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      const items = filtered.slice(start, start + options.limit).map((r) => ({
        id: r.id,
        title: r.title,
        slug: r.slug,
        description: r.description,
        filePath: r.filePath,
        fileName: r.fileName,
        fileType: r.fileType,
        fileSize: r.fileSize,
        isExternalLink: r.isExternalLink,
        downloadUrl: r.downloadUrl,
        publishedAt: r.publishedAt,
        categories: formatResource(r).categories,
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
    async getPublishedResourceBySlug(slug: string) {
      const found = resources.find(
        (r) => r.slug === slug && r.status === "published"
      );
      if (!found) {
        throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
      }
      return formatResource(found) as never;
    },
    async listAdminResources(options: ListAdminResourcesOptions) {
      const filtered = resources.filter((r) =>
        options.status ? r.status === options.status : true
      );
      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      const items = filtered
        .slice(start, start + options.limit)
        .map((r) => formatResource(r) as never);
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
    async getAdminResourceById(id: string) {
      const found = resources.find((r) => r.id === id);
      if (!found) {
        throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
      }
      return formatResource(found) as never;
    },
    async createResource(input: CreateResourceInput, uploadedBy: string) {
      if (resources.some((r) => r.slug === input.slug)) {
        throw new AppError(
          409,
          "CONFLICT",
          "A resource with this slug already exists."
        );
      }
      for (const cid of input.categoryIds) {
        const cat = categories.find(
          (c) => c.id === cid && c.contentType === "resource"
        );
        if (!cat) {
          throw new AppError(
            400,
            "INVALID_CATEGORIES",
            "Invalid resource categoryId."
          );
        }
      }
      const created: StoredResource = {
        id: randomUUID(),
        title: input.title,
        slug: input.slug,
        description: input.description ?? null,
        filePath: input.filePath,
        fileName: input.fileName ?? "external-resource",
        fileType: input.fileType,
        fileSize: null,
        isExternalLink: input.fileType === "text/uri-list",
        downloadUrl: input.filePath,
        status: "draft",
        uploadedBy,
        publishedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        categoryIds: [...new Set(input.categoryIds)],
      };
      resources.push(created);
      return formatResource(created) as never;
    },
    async updateResource(id: string, input: UpdateResourceInput) {
      const target = resources.find((r) => r.id === id);
      if (!target) {
        throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
      }
      if (input.categoryIds !== undefined) {
        for (const cid of input.categoryIds) {
          const cat = categories.find(
            (c) => c.id === cid && c.contentType === "resource"
          );
          if (!cat) {
            throw new AppError(
              400,
              "INVALID_CATEGORIES",
              "Invalid resource categoryId."
            );
          }
        }
        target.categoryIds = [...new Set(input.categoryIds)];
      }
      if (input.title !== undefined) target.title = input.title;
      if (input.slug !== undefined) target.slug = input.slug;
      if (input.description !== undefined) target.description = input.description;
      if (input.filePath !== undefined) target.filePath = input.filePath;
      if (input.fileType !== undefined) {
        target.fileType = input.fileType;
        target.isExternalLink = input.fileType === "text/uri-list";
      }
      target.updatedAt = new Date();
      return formatResource(target) as never;
    },
    async publishResource(id: string) {
      const target = resources.find((r) => r.id === id);
      if (!target) {
        throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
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
      return formatResource(target) as never;
    },
    async unpublishResource(id: string) {
      const target = resources.find((r) => r.id === id);
      if (!target) {
        throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
      }
      target.status = "draft";
      return formatResource(target) as never;
    },
    async deleteResource(id: string) {
      const idx = resources.findIndex((r) => r.id === id);
      if (idx === -1) {
        throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found.");
      }
      resources.splice(idx, 1);
    },
  };

  const app = express();
  app.use(express.json());
  const auth = createAuthenticateMiddleware(authDeps);
  app.use("/api/v1/resources", createResourceRouter(mockResourceService, auth));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe("Study Resources API", () => {
  const app = createInMemoryResourcesApp();
  const validCategoryId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const wrongCategoryId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  let resourceId = "";

  it("rejects unauthenticated resource creation (401)", async () => {
    const res = await request(app).post("/api/v1/resources").send({
      title: "Unauthorized Resource",
      slug: "unauthorized-resource",
      filePath: "https://example.com/notes.pdf",
    });
    assert.equal(res.status, 401);
  });

  it("rejects unsafe non-HTTP URLs (400)", async () => {
    const res = await request(app)
      .post("/api/v1/resources")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Unsafe URL Resource",
        slug: "unsafe-url-resource",
        filePath: "javascript:alert(1)",
      });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  });

  it("rejects non-resource categoryIds (400)", async () => {
    const res = await request(app)
      .post("/api/v1/resources")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Wrong Category Resource",
        slug: "wrong-category-resource",
        filePath: "https://example.com/notes.pdf",
        categoryIds: [wrongCategoryId],
      });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "INVALID_CATEGORIES");
  });

  it("creates draft resource with external URL and hides sentinel fileSize", async () => {
    const res = await request(app)
      .post("/api/v1/resources")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Geography Mapping Guide",
        slug: "geography-mapping-guide",
        description: "Curated map reference link.",
        filePath: "https://example.com/geography-guide",
        fileType: "text/uri-list",
      });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, "draft");
    assert.equal(res.body.data.fileSize, null);
    assert.equal(res.body.data.isExternalLink, true);
    resourceId = res.body.data.id;
  });

  it("prevents publishing without a category (400), then publishes after assigning category", async () => {
    const failPub = await request(app)
      .patch(`/api/v1/resources/${resourceId}/publish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(failPub.status, 400);
    assert.equal(failPub.body.error.code, "PUBLISH_VALIDATION_ERROR");

    const upd = await request(app)
      .patch(`/api/v1/resources/${resourceId}`)
      .set("Authorization", "Bearer tech-token")
      .send({ categoryIds: [validCategoryId] });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.data.status, "draft");

    const pub = await request(app)
      .patch(`/api/v1/resources/${resourceId}/publish`)
      .set("Authorization", "Bearer tech-token");
    assert.equal(pub.status, 200);
    assert.equal(pub.body.data.status, "published");
  });

  it("exposes published resource publicly and hides after unpublish", async () => {
    const listRes = await request(app).get("/api/v1/resources");
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.items.length, 1);

    const detailRes = await request(app).get(
      "/api/v1/resources/geography-mapping-guide"
    );
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.filePath, "https://example.com/geography-guide");

    const unpubRes = await request(app)
      .patch(`/api/v1/resources/${resourceId}/unpublish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(unpubRes.status, 200);
    assert.equal(unpubRes.body.data.status, "draft");

    const hiddenRes = await request(app).get(
      "/api/v1/resources/geography-mapping-guide"
    );
    assert.equal(hiddenRes.status, 404);
  });

  it("deletes resource cleanly", async () => {
    const delRes = await request(app)
      .delete(`/api/v1/resources/${resourceId}`)
      .set("Authorization", "Bearer tech-token");
    assert.equal(delRes.status, 200);

    const afterDel = await request(app)
      .get(`/api/v1/resources/admin/${resourceId}`)
      .set("Authorization", "Bearer tech-token");
    assert.equal(afterDel.status, 404);
  });
});
