import assert from "node:assert/strict";
import { describe, it } from "node:test";
import express from "express";
import request from "supertest";
import { errorHandler } from "../middleware/errorHandler";
import { createCategoryRouter } from "./category.routes";
import type { CategoryService } from "../services/category.service";

function createTestApp(serviceOverrides: Partial<CategoryService> = {}) {
  const calls: Array<{ contentType?: string; includeInactive?: boolean; limit?: number }> = [];

  const mockService: CategoryService = {
    async listCategories(options = {}) {
      calls.push(options);
      return [
        {
          id: "11111111-1111-4111-8111-111111111111",
          name: "Polity",
          slug: "polity",
          contentType: "article",
          description: null,
          isActive: true,
          createdAt: new Date("2026-01-01T00:00:00.000Z"),
          updatedAt: new Date("2026-01-01T00:00:00.000Z"),
        },
      ];
    },
    async createCategory() {
      throw new Error("Not implemented in test");
    },
    async updateCategory() {
      throw new Error("Not implemented in test");
    },
    async setCategoryStatus() {
      throw new Error("Not implemented in test");
    },
    async deleteCategory() {
      throw new Error("Not implemented in test");
    },
    ...serviceOverrides,
  };

  const app = express();
  app.use(express.json());
  app.use("/api/v1/categories", createCategoryRouter(mockService));
  app.use(errorHandler);

  return { app, calls };
}

describe("Category Routes — Defensive Bounding & Compatibility", () => {
  it("preserves { success: true, data: Category[] } response shape on GET /api/v1/categories", async () => {
    const { app, calls } = createTestApp();
    const res = await request(app).get("/api/v1/categories?contentType=article");

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(Array.isArray(res.body.data), true);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].slug, "polity");
    assert.equal(calls[0]?.contentType, "article");
    assert.equal(calls[0]?.includeInactive, false);
  });

  it("accepts a valid bounded limit query parameter", async () => {
    const { app, calls } = createTestApp();
    const res = await request(app).get("/api/v1/categories?limit=25");

    assert.equal(res.status, 200);
    assert.equal(calls[0]?.limit, 25);
  });

  it("rejects limit above MAX_CATEGORY_LIST_LIMIT (100) with 400", async () => {
    const { app } = createTestApp();
    const res = await request(app).get("/api/v1/categories?limit=101");

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it("rejects limit below 1 with 400", async () => {
    const { app } = createTestApp();
    const res = await request(app).get("/api/v1/categories?limit=0");

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });
});
