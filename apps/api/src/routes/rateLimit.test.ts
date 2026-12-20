import assert from "node:assert/strict";
import { describe, it } from "node:test";
import express from "express";
import request from "supertest";
import { createApp } from "../app";
import { createRateLimiters } from "../middleware/rateLimit";

describe("API Rate Limiting Middleware", () => {
  it("rate-limits public API routes with 429 JSON + Retry-After + standard headers while keeping /api/v1/health exempt", async () => {
    const limiters = createRateLimiters({ publicMax: 2 });
    const app = createApp({ publicApiLimiter: limiters.publicApiLimiter });

    const r1 = await request(app).get("/api/v1/does-not-exist-1");
    assert.equal(r1.status, 404);
    assert.ok(r1.headers["ratelimit-limit"]);
    assert.ok(r1.headers["ratelimit-remaining"]);

    const r2 = await request(app).get("/api/v1/does-not-exist-2");
    assert.equal(r2.status, 404);

    const r3 = await request(app).get("/api/v1/does-not-exist-3");
    assert.equal(r3.status, 429);
    assert.equal(r3.body.success, false);
    assert.equal(r3.body.error.code, "RATE_LIMIT_EXCEEDED");
    assert.ok(r3.headers["retry-after"]);

    // Health endpoint must remain accessible even when the IP hit publicApiLimiter
    const healthRes = await request(app).get("/api/v1/health");
    assert.notEqual(healthRes.status, 429);
  });

  it("enforces quizAttemptLimiter, authMeLimiter, pdfUploadLimiter, and youtubeSyncLimiter", async () => {
    const limiters = createRateLimiters({
      quizAttemptMax: 2,
      authMeMax: 2,
      pdfUploadMax: 2,
      youtubeSyncMax: 2,
    });

    const app = express();
    app.use(express.json());
    app.post("/quiz-check", limiters.quizAttemptLimiter, (_req, res) => {
      res.status(200).json({ ok: true });
    });
    app.get("/auth-me", limiters.authMeLimiter, (_req, res) => {
      res.status(200).json({ ok: true });
    });
    app.post("/upload", limiters.pdfUploadLimiter, (_req, res) => {
      res.status(200).json({ ok: true });
    });
    app.post("/sync", limiters.youtubeSyncLimiter, (_req, res) => {
      res.status(200).json({ ok: true });
    });

    for (const [method, path] of [
      ["post", "/quiz-check"],
      ["get", "/auth-me"],
      ["post", "/upload"],
      ["post", "/sync"],
    ] as const) {
      const a = await request(app)[method](path);
      const b = await request(app)[method](path);
      const c = await request(app)[method](path);
      assert.equal(a.status, 200);
      assert.equal(b.status, 200);
      assert.equal(c.status, 429);
      assert.equal(c.body.error.code, "RATE_LIMIT_EXCEEDED");
      assert.ok(c.headers["retry-after"]);
    }
  });

  it("keys adminWriteLimiter by authenticated req.auth.userId and ignores req.body.userId spoofing", async () => {
    const limiters = createRateLimiters({ adminWriteMax: 2 });
    const app = express();
    app.use(express.json());

    // Simulate verified auth middleware setting req.auth.userId from header
    app.use((req, _res, next) => {
      const uid = req.header("x-test-auth-user");
      if (uid) {
        req.auth = {
          userId: uid,
          fullName: "Test Admin",
          role: "educator",
        };
      }
      next();
    });

    app.post("/admin-write", limiters.adminWriteLimiter, (_req, res) => {
      res.status(200).json({ ok: true });
    });

    // User A sends 2 writes, attempting to spoof userId in body on the 2nd & 3rd
    const a1 = await request(app)
      .post("/admin-write")
      .set("x-test-auth-user", "admin-a")
      .send({ userId: "spoof-1" });
    assert.equal(a1.status, 200);

    const a2 = await request(app)
      .post("/admin-write")
      .set("x-test-auth-user", "admin-a")
      .send({ userId: "spoof-2" });
    assert.equal(a2.status, 200);

    // 3rd request for admin-a is blocked even with a spoofed body userId
    const a3 = await request(app)
      .post("/admin-write")
      .set("x-test-auth-user", "admin-a")
      .send({ userId: "spoof-3" });
    assert.equal(a3.status, 429);

    // Different authenticated admin (admin-b) from same IP still has its own bucket
    const b1 = await request(app)
      .post("/admin-write")
      .set("x-test-auth-user", "admin-b")
      .send({});
    assert.equal(b1.status, 200);
  });
});
