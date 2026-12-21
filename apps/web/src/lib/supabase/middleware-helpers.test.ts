import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseSupabaseMiddlewareEnv,
  resolveAdminMiddlewareRedirect,
} from "./middleware-helpers";

describe("Admin Middleware Helpers", () => {
  it("parses valid Supabase URLs and trims surrounding quotes/whitespace", () => {
    const parsed = parseSupabaseMiddlewareEnv(
      ' "https://example.supabase.co/" ',
      " 'anon-key-123' "
    );
    assert.deepEqual(parsed, {
      url: "https://example.supabase.co",
      anonKey: "anon-key-123",
    });
  });

  it("rejects missing, malformed, or non-HTTP Supabase URLs without throwing", () => {
    assert.equal(parseSupabaseMiddlewareEnv(undefined, "key"), null);
    assert.equal(parseSupabaseMiddlewareEnv("https://example.supabase.co", ""), null);
    assert.equal(parseSupabaseMiddlewareEnv("not-a-valid-url", "key"), null);
    assert.equal(parseSupabaseMiddlewareEnv("ftp://example.supabase.co", "key"), null);
  });

  it("enforces fail-closed redirects for unauthenticated admin routes", () => {
    assert.equal(resolveAdminMiddlewareRedirect("/", false), null);
    assert.equal(resolveAdminMiddlewareRedirect("/videos", false), null);
    assert.equal(resolveAdminMiddlewareRedirect("/admin/login", false), null);
    assert.equal(resolveAdminMiddlewareRedirect("/admin", false), "/admin/login");
    assert.equal(
      resolveAdminMiddlewareRedirect("/admin/videos", false),
      "/admin/login"
    );
  });

  it("redirects authenticated users away from /admin/login and allows /admin/videos", () => {
    assert.equal(resolveAdminMiddlewareRedirect("/admin/login", true), "/admin");
    assert.equal(resolveAdminMiddlewareRedirect("/admin", true), null);
    assert.equal(resolveAdminMiddlewareRedirect("/admin/videos", true), null);
  });
});
