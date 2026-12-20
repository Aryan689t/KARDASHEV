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
  CreateUpdateInput,
  ListAdminUpdatesOptions,
  ListPublicUpdatesOptions,
  UpdateService,
  UpdateUpdateInput,
} from "../services/update.service";
import { createUpdateRouter } from "./update.routes";

interface StoredUpdate {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  organization: string | null;
  officialUrl: string | null;
  notificationDate: Date | null;
  deadline: Date | null;
  status: PublishStatus;
  createdBy: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  categoryIds: string[];
}

function createInMemoryUpdatesApp() {
  const categories = [
    {
      id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      name: "UPSC Notifications",
      slug: "upsc-notifications",
      contentType: "update" as ContentType,
      isActive: true,
    },
    {
      id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
      name: "Polity Articles",
      slug: "polity-articles",
      contentType: "article" as ContentType,
      isActive: true,
    },
  ];

  const updates: StoredUpdate[] = [];

  const hydrate = (u: StoredUpdate) => ({
    id: u.id,
    title: u.title,
    slug: u.slug,
    description: u.description,
    organization: u.organization,
    officialUrl: u.officialUrl,
    notificationDate: u.notificationDate,
    deadline: u.deadline,
    status: u.status,
    createdBy: u.createdBy,
    publishedAt: u.publishedAt,
    deletedAt: null,
    deletedBy: null,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
    creator: { id: u.createdBy, fullName: "Satender Sir" },
    categories: u.categoryIds
      .map((cid) => categories.find((c) => c.id === cid))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => ({ updateId: u.id, categoryId: c.id, category: c })),
  });

  const service: UpdateService = {
    async listPublishedUpdates(options: ListPublicUpdatesOptions) {
      let filtered = updates.filter((u) => u.status === "published");
      if (options.category) {
        filtered = filtered.filter((u) =>
          u.categoryIds.some(
            (cid) =>
              categories.find((c) => c.id === cid && c.isActive)?.slug ===
              options.category
          )
        );
      }
      if (options.q) {
        const needle = options.q.toLowerCase();
        filtered = filtered.filter(
          (u) =>
            u.title.toLowerCase().includes(needle) ||
            (u.organization ?? "").toLowerCase().includes(needle) ||
            (u.description ?? "").toLowerCase().includes(needle)
        );
      }
      filtered.sort((a, b) => {
        const ta = (a.publishedAt ?? a.createdAt).getTime();
        const tb = (b.publishedAt ?? b.createdAt).getTime();
        return options.sort === "older" ? ta - tb : tb - ta;
      });
      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      const items = filtered
        .slice(start, start + options.limit)
        .map((u) => hydrate(u));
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

    async getPublishedUpdateBySlug(slug: string) {
      const found = updates.find(
        (u) => u.slug === slug && u.status === "published"
      );
      if (!found) {
        throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
      }
      return hydrate(found);
    },

    async listAdminUpdates(options: ListAdminUpdatesOptions) {
      let filtered = [...updates];
      if (options.status) {
        filtered = filtered.filter((u) => u.status === options.status);
      }
      if (options.categoryId) {
        filtered = filtered.filter((u) =>
          u.categoryIds.includes(options.categoryId!)
        );
      }
      if (options.q) {
        const needle = options.q.toLowerCase();
        filtered = filtered.filter(
          (u) =>
            u.title.toLowerCase().includes(needle) ||
            (u.organization ?? "").toLowerCase().includes(needle)
        );
      }
      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      return {
        items: filtered.slice(start, start + options.limit).map(hydrate),
        pagination: {
          page: options.page,
          limit: options.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / options.limit)),
        },
      };
    },

    async getAdminUpdateById(id: string) {
      const found = updates.find((u) => u.id === id);
      if (!found) {
        throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
      }
      return hydrate(found);
    },

    async createUpdate(input: CreateUpdateInput, createdBy: string) {
      if (updates.some((u) => u.slug === input.slug)) {
        throw new AppError(
          409,
          "CONFLICT",
          "An exam update with this slug already exists."
        );
      }
      for (const cid of input.categoryIds) {
        const cat = categories.find(
          (c) => c.id === cid && c.contentType === "update"
        );
        if (!cat) {
          throw new AppError(
            400,
            "INVALID_CATEGORIES",
            "One or more categoryIds are invalid or do not belong to update categories."
          );
        }
      }
      const now = new Date();
      const created: StoredUpdate = {
        id: randomUUID(),
        title: input.title,
        slug: input.slug,
        description: input.description ?? null,
        organization: input.organization ?? null,
        officialUrl: input.officialUrl ?? null,
        notificationDate: input.notificationDate ?? null,
        deadline: input.deadline ?? null,
        status: "draft",
        createdBy,
        publishedAt: null,
        createdAt: now,
        updatedAt: now,
        categoryIds: [...new Set(input.categoryIds)],
      };
      updates.push(created);
      return hydrate(created);
    },

    async updateUpdate(id: string, input: UpdateUpdateInput) {
      const existing = updates.find((u) => u.id === id);
      if (!existing) {
        throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
      }
      if (
        input.slug &&
        updates.some((u) => u.slug === input.slug && u.id !== id)
      ) {
        throw new AppError(
          409,
          "CONFLICT",
          "An exam update with this slug already exists."
        );
      }
      if (input.categoryIds !== undefined) {
        for (const cid of input.categoryIds) {
          const cat = categories.find(
            (c) => c.id === cid && c.contentType === "update"
          );
          if (!cat) {
            throw new AppError(
              400,
              "INVALID_CATEGORIES",
              "One or more categoryIds are invalid or do not belong to update categories."
            );
          }
        }
        existing.categoryIds = [...new Set(input.categoryIds)];
      }
      if (input.title !== undefined) existing.title = input.title;
      if (input.slug !== undefined) existing.slug = input.slug;
      if (input.description !== undefined) {
        existing.description = input.description;
      }
      if (input.organization !== undefined) {
        existing.organization = input.organization;
      }
      if (input.officialUrl !== undefined) {
        existing.officialUrl = input.officialUrl;
      }
      if (input.notificationDate !== undefined) {
        existing.notificationDate = input.notificationDate;
      }
      if (input.deadline !== undefined) existing.deadline = input.deadline;
      existing.updatedAt = new Date();
      return hydrate(existing);
    },

    async publishUpdate(id: string) {
      const existing = updates.find((u) => u.id === id);
      if (!existing) {
        throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
      }
      if (!existing.title.trim()) {
        throw new AppError(
          400,
          "PUBLISH_VALIDATION_FAILED",
          "An exam update must have a non-empty title before publishing."
        );
      }
      const validCats = existing.categoryIds.filter((cid) =>
        categories.some((c) => c.id === cid && c.contentType === "update")
      );
      if (validCats.length === 0) {
        throw new AppError(
          400,
          "PUBLISH_VALIDATION_FAILED",
          "Assign at least one update category before publishing."
        );
      }
      existing.status = "published";
      existing.publishedAt = existing.publishedAt ?? new Date();
      existing.updatedAt = new Date();
      return hydrate(existing);
    },

    async unpublishUpdate(id: string) {
      const existing = updates.find((u) => u.id === id);
      if (!existing) {
        throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
      }
      existing.status = "draft";
      existing.updatedAt = new Date();
      return hydrate(existing);
    },

    async deleteUpdate(id: string) {
      const idx = updates.findIndex((u) => u.id === id);
      if (idx === -1) {
        throw new AppError(404, "UPDATE_NOT_FOUND", "Exam update not found.");
      }
      updates.splice(idx, 1);
    },
  };

  const authDeps: AuthDependencies = {
    async verifyToken(token) {
      if (token === "educator-token") {
        return {
          id: "11111111-1111-4111-8111-111111111111",
          email: "educator@kardashev.test",
        };
      }
      if (token === "inactive-token") {
        return {
          id: "33333333-3333-4333-8333-333333333333",
          email: "inactive@kardashev.test",
        };
      }
      return null;
    },
    async findProfile(userId: string) {
      if (userId === "11111111-1111-4111-8111-111111111111") {
        return {
          id: userId,
          fullName: "Satender Sir",
          role: "educator",
          isActive: true,
        };
      }
      if (userId === "33333333-3333-4333-8333-333333333333") {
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

  const app = express();
  app.use(express.json());
  app.use(
    "/api/v1/updates",
    createUpdateRouter(service, createAuthenticateMiddleware(authDeps))
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, updateCatId: categories[0].id, articleCatId: categories[1].id };
}

describe("Exam Updates CMS API", () => {
  it("rejects unauthenticated and inactive admin requests (401 / 403)", async () => {
    const { app } = createInMemoryUpdatesApp();

    const unauthRes = await request(app).get("/api/v1/updates/admin");
    assert.equal(unauthRes.status, 401);

    const inactiveRes = await request(app)
      .post("/api/v1/updates")
      .set("Authorization", "Bearer inactive-token")
      .send({ title: "Test", slug: "test" });
    assert.equal(inactiveRes.status, 403);
  });

  it("rejects unsafe officialUrl schemes and invalid date inputs (400)", async () => {
    const { app } = createInMemoryUpdatesApp();

    const badUrlRes = await request(app)
      .post("/api/v1/updates")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Bad URL Update",
        slug: "bad-url-update",
        officialUrl: "javascript:alert(1)",
      });
    assert.equal(badUrlRes.status, 400);

    const badDateRes = await request(app)
      .post("/api/v1/updates")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Bad Date Update",
        slug: "bad-date-update",
        notificationDate: "not-a-valid-date",
      });
    assert.equal(badDateRes.status, 400);
  });

  it("rejects non-update categoryIds and duplicate slugs (400 / 409)", async () => {
    const { app, articleCatId } = createInMemoryUpdatesApp();

    const wrongCatRes = await request(app)
      .post("/api/v1/updates")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Wrong Category",
        slug: "wrong-category",
        categoryIds: [articleCatId],
      });
    assert.equal(wrongCatRes.status, 400);

    const firstRes = await request(app)
      .post("/api/v1/updates")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "UPSC Calendar",
        slug: "upsc-calendar",
      });
    assert.equal(firstRes.status, 201);
    assert.equal(firstRes.body.data.status, "draft");
    assert.equal(
      firstRes.body.data.createdBy,
      "11111111-1111-4111-8111-111111111111"
    );

    const dupRes = await request(app)
      .post("/api/v1/updates")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "UPSC Calendar Copy",
        slug: "upsc-calendar",
      });
    assert.equal(dupRes.status, 409);
  });

  it("hides drafts publicly, requires category to publish, preserves status on edit, and supports unpublish/delete", async () => {
    const { app, updateCatId } = createInMemoryUpdatesApp();

    const createRes = await request(app)
      .post("/api/v1/updates")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "UPSC CSE Notification",
        slug: "upsc-cse-notification",
        organization: "UPSC",
        officialUrl: "https://upsc.gov.in",
        notificationDate: "2026-02-01",
        deadline: "2026-02-21",
        description: "Official notification overview.",
      });
    assert.equal(createRes.status, 201);
    const updateId = createRes.body.data.id as string;

    // Draft hidden publicly
    const publicListBefore = await request(app).get("/api/v1/updates");
    assert.equal(publicListBefore.status, 200);
    assert.equal(publicListBefore.body.data.items.length, 0);

    const publicSlugBefore = await request(app).get(
      "/api/v1/updates/upsc-cse-notification"
    );
    assert.equal(publicSlugBefore.status, 404);

    // Publish without category rejected
    const publishFail = await request(app)
      .patch(`/api/v1/updates/${updateId}/publish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(publishFail.status, 400);

    // Assign category and publish
    const patchCat = await request(app)
      .patch(`/api/v1/updates/${updateId}`)
      .set("Authorization", "Bearer educator-token")
      .send({ categoryIds: [updateCatId] });
    assert.equal(patchCat.status, 200);

    const publishOk = await request(app)
      .patch(`/api/v1/updates/${updateId}/publish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(publishOk.status, 200);
    assert.equal(publishOk.body.data.status, "published");
    const publishedAt = publishOk.body.data.publishedAt;
    assert.ok(publishedAt);

    // Edit published update preserves published status and publishedAt
    const editPublished = await request(app)
      .patch(`/api/v1/updates/${updateId}`)
      .set("Authorization", "Bearer educator-token")
      .send({ organization: "Union Public Service Commission" });
    assert.equal(editPublished.status, 200);
    assert.equal(editPublished.body.data.status, "published");
    assert.equal(editPublished.body.data.publishedAt, publishedAt);

    // Public endpoints now return it
    const publicListAfter = await request(app).get(
      "/api/v1/updates?category=upsc-notifications&q=Commission&sort=latest"
    );
    assert.equal(publicListAfter.status, 200);
    assert.equal(publicListAfter.body.data.items.length, 1);

    const publicSlugAfter = await request(app).get(
      "/api/v1/updates/upsc-cse-notification"
    );
    assert.equal(publicSlugAfter.status, 200);
    assert.equal(
      publicSlugAfter.body.data.organization,
      "Union Public Service Commission"
    );

    // Unpublish hides publicly while preserving content
    const unpublishRes = await request(app)
      .patch(`/api/v1/updates/${updateId}/unpublish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(unpublishRes.status, 200);
    assert.equal(unpublishRes.body.data.status, "draft");
    assert.equal(
      unpublishRes.body.data.description,
      "Official notification overview."
    );

    const publicAfterUnpublish = await request(app).get(
      "/api/v1/updates/upsc-cse-notification"
    );
    assert.equal(publicAfterUnpublish.status, 404);

    // Delete
    const delRes = await request(app)
      .delete(`/api/v1/updates/${updateId}`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(delRes.status, 200);
  });
});
