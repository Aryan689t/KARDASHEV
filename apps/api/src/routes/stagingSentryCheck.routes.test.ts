import assert from "node:assert/strict";
import { describe, it } from "node:test";
import express from "express";
import request from "supertest";
import { createApp } from "../app";
import { env } from "../config/env";
import { createStagingSentryCheckRouter } from "./stagingSentryCheck.routes";

describe("Temporary Staging Backend Sentry Verification Endpoint", () => {
  it("is not registered in createApp when SENTRY_ENVIRONMENT is not staging", async () => {
    const previousEnv = env.SENTRY_ENVIRONMENT;
    try {
      env.SENTRY_ENVIRONMENT = "production";
      const app = createApp();
      const res = await request(app).post(
        "/api/v1/internal/staging-sentry-check"
      );
      assert.equal(res.status, 404);
    } finally {
      env.SENTRY_ENVIRONMENT = previousEnv;
    }
  });

  it("rejects unauthenticated requests with 401", async () => {
    const previousEnv = env.SENTRY_ENVIRONMENT;
    try {
      env.SENTRY_ENVIRONMENT = "staging";
      const app = createApp();
      const res = await request(app).post(
        "/api/v1/internal/staging-sentry-check"
      );
      assert.equal(res.status, 401);
    } finally {
      env.SENTRY_ENVIRONMENT = previousEnv;
    }
  });

  it("forbids educator role with 403", async () => {
    const previousEnv = env.SENTRY_ENVIRONMENT;
    try {
      env.SENTRY_ENVIRONMENT = "staging";
      const app = express();
      app.use(
        "/api/v1/internal",
        createStagingSentryCheckRouter({
          authMiddleware: (req, _res, next) => {
            req.auth = {
              userId: "educator-user-id",
              email: "educator@example.com",
              role: "educator",
              fullName: "Educator User",
            };
            next();
          },
        })
      );

      const res = await request(app).post(
        "/api/v1/internal/staging-sentry-check"
      );
      assert.equal(res.status, 403);
    } finally {
      env.SENTRY_ENVIRONMENT = previousEnv;
    }
  });

  it("captures and flushes verification exception for technical_admin on staging only", async () => {
    const previousEnv = env.SENTRY_ENVIRONMENT;
    try {
      env.SENTRY_ENVIRONMENT = "staging";
      let capturedMessage = "";
      let flushCalled = false;

      const app = express();
      app.use(
        "/api/v1/internal",
        createStagingSentryCheckRouter({
          authMiddleware: (req, _res, next) => {
            req.auth = {
              userId: "tech-admin-user-id",
              email: "tech@example.com",
              role: "technical_admin",
              fullName: "Tech Admin",
            };
            next();
          },
          captureFn: (error) => {
            capturedMessage =
              error instanceof Error ? error.message : String(error);
            return "test-event-id-123";
          },
          flushFn: async () => {
            flushCalled = true;
            return true;
          },
        })
      );

      const res = await request(app).post(
        "/api/v1/internal/staging-sentry-check"
      );
      assert.equal(res.status, 200);
      assert.equal(
        capturedMessage,
        "KARDASHEV_STAGING_BACKEND_SENTRY_VERIFICATION"
      );
      assert.equal(flushCalled, true);
      assert.deepEqual(res.body, {
        success: true,
        data: {
          eventId: "test-event-id-123",
          flushed: true,
        },
      });
    } finally {
      env.SENTRY_ENVIRONMENT = previousEnv;
    }
  });
});
