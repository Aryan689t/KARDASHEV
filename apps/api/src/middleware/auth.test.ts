import assert from "node:assert/strict";
import { describe, it } from "node:test";
import express from "express";
import request from "supertest";
import {
  createAuthenticateMiddleware,
  type AuthDependencies,
} from "./authenticate";
import { authorize } from "./authorize";
import { errorHandler } from "./errorHandler";

function createTestApp(deps: AuthDependencies) {
  const app = express();
  const auth = createAuthenticateMiddleware(deps);

  app.get(
    "/protected/any-admin",
    auth,
    authorize("educator", "technical_admin"),
    (req, res) => {
      res.status(200).json({ success: true, data: req.auth });
    }
  );

  app.get(
    "/protected/tech-only",
    auth,
    authorize("technical_admin"),
    (req, res) => {
      res.status(200).json({ success: true, data: req.auth });
    }
  );

  app.get("/protected/missing-auth-middleware", authorize("educator"), (_req, res) => {
    res.status(200).json({ success: true });
  });

  app.use(errorHandler);
  return app;
}

describe("Authentication and Role-Based Authorization Middleware", () => {
  const baseDeps: AuthDependencies = {
    async verifyToken(token) {
      if (token === "valid-educator-token") {
        return { id: "user-educator-1", email: "educator@example.com" };
      }
      if (token === "valid-tech-token") {
        return { id: "user-tech-1", email: "tech@example.com" };
      }
      if (token === "valid-no-profile-token") {
        return { id: "user-unprovisioned", email: "nobody@example.com" };
      }
      if (token === "valid-inactive-token") {
        return { id: "user-inactive", email: "inactive@example.com" };
      }
      return null;
    },

    async findProfile(userId) {
      if (userId === "user-educator-1") {
        return {
          id: "user-educator-1",
          fullName: "Satender Sir",
          role: "educator",
          isActive: true,
        };
      }
      if (userId === "user-tech-1") {
        return {
          id: "user-tech-1",
          fullName: "Aryan",
          role: "technical_admin",
          isActive: true,
        };
      }
      if (userId === "user-inactive") {
        return {
          id: "user-inactive",
          fullName: "Inactive Admin",
          role: "educator",
          isActive: false,
        };
      }
      return null;
    },
  };

  const app = createTestApp(baseDeps);

  it("rejects requests with missing Authorization header (401)", async () => {
    const res = await request(app).get("/protected/any-admin");
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, "AUTH_REQUIRED");
  });

  it("rejects requests with malformed Bearer header (401)", async () => {
    const res = await request(app)
      .get("/protected/any-admin")
      .set("Authorization", "Bearer   ");
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, "AUTH_REQUIRED");
  });

  it("rejects invalid or expired tokens (401)", async () => {
    const res = await request(app)
      .get("/protected/any-admin")
      .set("Authorization", "Bearer expired-or-invalid-token");
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, "INVALID_TOKEN");
  });

  it("rejects valid token when no profile row exists (403)", async () => {
    const res = await request(app)
      .get("/protected/any-admin")
      .set("Authorization", "Bearer valid-no-profile-token");
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, "PROFILE_NOT_FOUND");
  });

  it("rejects valid token when profile is inactive (403)", async () => {
    const res = await request(app)
      .get("/protected/any-admin")
      .set("Authorization", "Bearer valid-inactive-token");
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, "ACCOUNT_INACTIVE");
  });

  it("allows active educator on educator/technical_admin route (200)", async () => {
    const res = await request(app)
      .get("/protected/any-admin")
      .set("Authorization", "Bearer valid-educator-token");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.role, "educator");
    assert.equal(res.body.data.userId, "user-educator-1");
  });

  it("forbids educator on technical_admin-only route (403)", async () => {
    const res = await request(app)
      .get("/protected/tech-only")
      .set("Authorization", "Bearer valid-educator-token");
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, "FORBIDDEN");
  });

  it("allows active technical_admin on technical_admin-only route (200)", async () => {
    const res = await request(app)
      .get("/protected/tech-only")
      .set("Authorization", "Bearer valid-tech-token");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.role, "technical_admin");
  });

  it("fails closed (401) if authorize is mounted without authenticate", async () => {
    const res = await request(app).get("/protected/missing-auth-middleware");
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, "AUTH_REQUIRED");
  });
});
