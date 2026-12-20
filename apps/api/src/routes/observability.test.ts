import assert from "node:assert/strict";
import { describe, it } from "node:test";
import request from "supertest";
import { createApp } from "../app";
import {
  REDACTED_VALUE,
  isBackendSentryEnabled,
  sanitizeHeaders,
  sanitizeQueryString,
  sanitizeSentryEvent,
  scrubSensitiveString,
} from "../config/sentry";
import { resolveRequestId } from "../middleware/requestLogger";

describe("Observability, Sanitization, and Health Checks", () => {
  it("keeps backend Sentry disabled when SENTRY_DSN is not configured in test", () => {
    assert.equal(isBackendSentryEnabled(), false);
  });

  it("scrubs database URLs, bearer tokens, JWTs, and secret key-value pairs", () => {
    const raw =
      "Failed connecting to postgresql://postgres:supersecret@db.example.supabase.co:5432/postgres?sslmode=require with Bearer abc.def.ghi and token=my_secret_value and eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3OCJ9.signature123456";
    const scrubbed = scrubSensitiveString(raw);

    assert.equal(scrubbed.includes("supersecret"), false);
    assert.equal(scrubbed.includes("db.example.supabase.co"), false);
    assert.equal(scrubbed.includes("abc.def.ghi"), false);
    assert.equal(scrubbed.includes("my_secret_value"), false);
    assert.equal(scrubbed.includes("eyJhbGciOiJIUzI1NiJ9"), false);
    assert.equal(scrubbed.includes(REDACTED_VALUE), true);
  });

  it("sanitizes sensitive request headers and query parameters", () => {
    const headers = sanitizeHeaders({
      authorization: "Bearer topsecret",
      cookie: "sb-access-token=secret",
      "x-attempt-token": "attempt-secret",
      "content-type": "application/json",
    });

    assert.equal(headers?.authorization, REDACTED_VALUE);
    assert.equal(headers?.cookie, REDACTED_VALUE);
    assert.equal(headers?.["x-attempt-token"], REDACTED_VALUE);
    assert.equal(headers?.["content-type"], "application/json");

    const query = sanitizeQueryString("page=1&token=abc123&password=xyz");
    assert.equal(
      query,
      `page=1&token=${encodeURIComponent(REDACTED_VALUE)}&password=${encodeURIComponent(REDACTED_VALUE)}`
    );
  });

  it("strips request bodies, cookies, PII, and sensitive extras from Sentry events", () => {
    const sanitized = sanitizeSentryEvent({
      type: undefined,
      message: "DB error: postgres://user:pass@host:5432/db",
      request: {
        url: "https://api.example.com/api/v1/auth/me?token=secret123",
        cookies: { session: "secret-cookie" },
        data: { password: "my-password", email: "user@example.com" },
        headers: {
          authorization: "Bearer jwt-token",
          "x-request-id": "req-123",
        },
        query_string: "token=secret123&page=2",
      },
      user: {
        id: "user-1",
        email: "admin@example.com",
        ip_address: "203.0.113.10",
        username: "admin",
      },
      extra: {
        password: "secret",
        nested: {
          database_url: "postgresql://postgres:pw@host:5432/db",
          safeCount: 3,
        },
      },
    });

    assert.ok(sanitized);
    assert.equal(sanitized.request?.cookies, undefined);
    assert.equal(sanitized.request?.data, undefined);
    assert.equal(sanitized.request?.headers?.authorization, REDACTED_VALUE);
    assert.equal(sanitized.request?.headers?.["x-request-id"], "req-123");
    assert.equal(sanitized.user?.email, undefined);
    assert.equal(sanitized.user?.ip_address, undefined);
    assert.equal(sanitized.user?.username, undefined);
    assert.equal(sanitized.user?.id, "user-1");
    assert.equal(sanitized.message?.includes("pass@host"), false);
    assert.equal((sanitized.extra as Record<string, unknown>)?.password, REDACTED_VALUE);
    assert.equal(
      (
        (sanitized.extra as Record<string, Record<string, unknown>>)?.nested
          ?.database_url
      ),
      REDACTED_VALUE
    );
    assert.equal(
      ((sanitized.extra as Record<string, Record<string, unknown>>)?.nested?.safeCount),
      3
    );
  });

  it("assigns X-Request-Id correlation headers and rejects malformed incoming IDs", () => {
    assert.equal(resolveRequestId("render-req-42"), "render-req-42");
    const generated = resolveRequestId("bad\nheader value!");
    assert.match(generated, /^[0-9a-f-]{36}$/i);
  });

  it("serves lightweight /api/v1/health/live without database dependency and echoes X-Request-Id", async () => {
    const app = createApp();
    const res = await request(app)
      .get("/api/v1/health/live")
      .set("X-Request-Id", "probe-123");

    assert.equal(res.status, 200);
    assert.equal(res.headers["x-request-id"], "probe-123");
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, "ok");
    assert.equal(res.body.data.service, "kardashev-api");
    assert.equal(res.body.data.database, undefined);
  });

  it("returns sanitized database status on /api/v1/health and /api/v1/health/ready without leaking credentials", async () => {
    const app = createApp();
    const res = await request(app).get("/api/v1/health/ready");

    assert.ok(res.status === 200 || res.status === 503);
    assert.ok(res.headers["x-request-id"]);
    assert.equal(res.body.data.service, "kardashev-api");
    const serialized = JSON.stringify(res.body);
    assert.equal(serialized.includes("postgresql://"), false);
    assert.equal(serialized.includes("postgres://"), false);
    assert.equal(serialized.includes("SUPABASE_SERVICE_ROLE_KEY"), false);
  });
});
