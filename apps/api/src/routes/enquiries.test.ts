import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { describe, it } from "node:test";
import type { EnquiryStatus } from "@prisma/client";
import express from "express";
import request from "supertest";
import {
  createAuthenticateMiddleware,
  type AuthDependencies,
} from "../middleware/authenticate";
import { AppError, errorHandler } from "../middleware/errorHandler";
import { notFoundHandler } from "../middleware/notFoundHandler";
import { createRateLimiters } from "../middleware/rateLimit";
import type {
  EnquiryService,
  ListAdminEnquiriesOptions,
  SubmitEnquiryInput,
} from "../services/enquiry.service";
import { createEnquiryRouter } from "./enquiry.routes";

interface StoredEnquiry {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  status: EnquiryStatus;
  createdAt: Date;
  updatedAt: Date;
}

function createInMemoryEnquiryApp(enquiryLimit = 5) {
  const store: StoredEnquiry[] = [];

  const mockService: EnquiryService = {
    async submitEnquiry(input: SubmitEnquiryInput) {
      if (input.website && input.website.trim().length > 0) {
        return { accepted: true };
      }

      const now = new Date();
      const record: StoredEnquiry = {
        id: randomUUID(),
        name: input.name,
        email: input.email,
        phone: input.phone?.trim() ? input.phone.trim() : null,
        subject: input.subject,
        message: input.message,
        status: "new",
        createdAt: now,
        updatedAt: now,
      };
      store.unshift(record);

      return {
        accepted: true,
        id: record.id,
        createdAt: record.createdAt,
      };
    },

    async listAdminEnquiries(options: ListAdminEnquiriesOptions) {
      const filtered = store.filter((item) => {
        if (options.status && item.status !== options.status) return false;
        if (options.q) {
          const q = options.q.toLowerCase();
          return (
            item.name.toLowerCase().includes(q) ||
            item.email.toLowerCase().includes(q) ||
            (item.subject ?? "").toLowerCase().includes(q)
          );
        }
        return true;
      });

      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      const items = filtered.slice(start, start + options.limit);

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

    async updateEnquiryStatus(id: string, status: EnquiryStatus) {
      const item = store.find((e) => e.id === id);
      if (!item) {
        throw new AppError(404, "ENQUIRY_NOT_FOUND", "Enquiry not found.");
      }
      item.status = status;
      item.updatedAt = new Date();
      return item;
    },
  };

  const authDeps: AuthDependencies = {
    verifyToken: async (token: string) => {
      if (token === "educator-token") {
        return { id: "edu-1", email: "edu@example.com" };
      }
      if (token === "inactive-token") {
        return { id: "inact-1", email: "inactive@example.com" };
      }
      return null;
    },
    findProfile: async (id: string) => {
      if (id === "edu-1") {
        return {
          id: "edu-1",
          fullName: "Satender Sir",
          role: "educator",
          isActive: true,
        };
      }
      if (id === "inact-1") {
        return {
          id: "inact-1",
          fullName: "Inactive User",
          role: "educator",
          isActive: false,
        };
      }
      return null;
    },
  };

  const limiters = createRateLimiters({ enquirySubmitMax: enquiryLimit });

  const app = express();
  app.use(express.json());
  app.use(
    "/api/v1/enquiries",
    createEnquiryRouter(
      mockService,
      createAuthenticateMiddleware(authDeps),
      limiters.enquirySubmitLimiter
    )
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, store };
}

describe("Contact Enquiry API", () => {
  it("accepts valid public enquiry submissions without leaking private fields", async () => {
    const { app, store } = createInMemoryEnquiryApp();

    const res = await request(app).post("/api/v1/enquiries").send({
      name: "Aarav Sharma",
      email: "aarav@example.com",
      subject: "UPSC Geography Optional",
      message: "Hello, I would like to know about upcoming geography lectures.",
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.accepted, true);
    assert.ok(res.body.data.id);
    // Ensure sensitive fields are never echoed back publicly
    assert.equal(res.body.data.email, undefined);
    assert.equal(res.body.data.message, undefined);
    assert.equal(store.length, 1);
    assert.equal(store[0]?.status, "new");
  });

  it("rejects invalid enquiry payloads with 400 VALIDATION_ERROR", async () => {
    const { app, store } = createInMemoryEnquiryApp();

    const res = await request(app).post("/api/v1/enquiries").send({
      name: "A",
      email: "not-an-email",
      subject: "Hi",
      message: "Short",
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
    assert.equal(store.length, 0);
  });

  it("silently accepts honeypot submissions without persisting them", async () => {
    const { app, store } = createInMemoryEnquiryApp();

    const res = await request(app).post("/api/v1/enquiries").send({
      name: "Spam Bot",
      email: "bot@spam.example",
      subject: "Buy links now",
      message: "Automated spam message with sufficient length.",
      website: "https://spam.example",
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.accepted, true);
    assert.equal(res.body.data.id, undefined);
    assert.equal(store.length, 0);
  });

  it("enforces 5 requests per IP per 15-minute rate limit on public submissions", async () => {
    const { app } = createInMemoryEnquiryApp(5);

    const payload = {
      name: "Aspirant",
      email: "aspirant@example.com",
      subject: "Course enquiry",
      message: "Checking availability of study materials for Prelims.",
    };

    for (let i = 0; i < 5; i += 1) {
      const ok = await request(app).post("/api/v1/enquiries").send(payload);
      assert.equal(ok.status, 201);
    }

    const blocked = await request(app).post("/api/v1/enquiries").send(payload);
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.error.code, "RATE_LIMIT_EXCEEDED");
  });

  it("protects admin enquiry listing and status updates against unauthorized access", async () => {
    const { app } = createInMemoryEnquiryApp();
    const someId = randomUUID();

    const unauthList = await request(app).get("/api/v1/enquiries/admin");
    assert.equal(unauthList.status, 401);

    const inactiveList = await request(app)
      .get("/api/v1/enquiries/admin")
      .set("Authorization", "Bearer inactive-token");
    assert.equal(inactiveList.status, 403);

    const unauthPatch = await request(app)
      .patch(`/api/v1/enquiries/${someId}/status`)
      .send({ status: "resolved" });
    assert.equal(unauthPatch.status, 401);
  });

  it("supports admin pagination, filtering, and status transitions", async () => {
    const { app } = createInMemoryEnquiryApp(10);

    for (let i = 1; i <= 3; i += 1) {
      await request(app)
        .post("/api/v1/enquiries")
        .send({
          name: `Student ${i}`,
          email: `student${i}@example.com`,
          subject: `Subject ${i}`,
          message: `This is enquiry number ${i} with enough detail.`,
        });
    }

    const page1 = await request(app)
      .get("/api/v1/enquiries/admin?page=1&limit=2")
      .set("Authorization", "Bearer educator-token");
    assert.equal(page1.status, 200);
    assert.equal(page1.body.data.items.length, 2);
    assert.equal(page1.body.data.pagination.total, 3);
    assert.equal(page1.body.data.pagination.totalPages, 2);

    const targetId = page1.body.data.items[0].id as string;
    const updated = await request(app)
      .patch(`/api/v1/enquiries/${targetId}/status`)
      .set("Authorization", "Bearer educator-token")
      .send({ status: "in_progress" });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.status, "in_progress");

    const filtered = await request(app)
      .get("/api/v1/enquiries/admin?status=in_progress")
      .set("Authorization", "Bearer educator-token");
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.data.items.length, 1);
    assert.equal(filtered.body.data.items[0].id, targetId);
  });
});
