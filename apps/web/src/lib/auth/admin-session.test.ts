import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { verifyAdminTokenWithBackend } from "./admin-session";

describe("Admin Backend Session Verification", () => {
  it("returns authenticated when /api/v1/auth/me returns active admin profile", async () => {
    const result = await verifyAdminTokenWithBackend({
      accessToken: "valid-token",
      userEmail: "admin@example.com",
      authMeUrl: "https://api.example.com/api/v1/auth/me",
      fetchImpl: async (_input, init) => {
        assert.equal(
          (init?.headers as Record<string, string>)?.Authorization,
          "Bearer valid-token"
        );
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              userId: "user-1",
              email: "admin@example.com",
              fullName: "Admin User",
              role: "technical_admin",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      },
    });

    assert.equal(result.status, "authenticated");
    if (result.status === "authenticated") {
      assert.equal(result.admin.role, "technical_admin");
    }
  });

  it("returns unauthorized on 401 or 403 from backend", async () => {
    const result = await verifyAdminTokenWithBackend({
      accessToken: "bad-token",
      userEmail: "user@example.com",
      authMeUrl: "https://api.example.com/api/v1/auth/me",
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            success: false,
            error: { code: "ACCOUNT_INACTIVE", message: "Inactive" },
          }),
          { status: 403 }
        ),
    });

    assert.equal(result.status, "unauthorized");
  });

  it("reports AUTH_NOT_CONFIGURED clearly instead of generic unreachable error", async () => {
    const result = await verifyAdminTokenWithBackend({
      accessToken: "valid-token",
      userEmail: "admin@example.com",
      authMeUrl: "https://api.example.com/api/v1/auth/me",
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            success: false,
            error: {
              code: "AUTH_NOT_CONFIGURED",
              message: "Authentication service is not configured.",
            },
          }),
          { status: 503 }
        ),
    });

    assert.equal(result.status, "backend_unavailable");
    if (result.status === "backend_unavailable") {
      assert.match(result.reason ?? "", /SUPABASE_URL/);
    }
  });

  it("returns backend_unavailable when fetch throws a network error", async () => {
    const result = await verifyAdminTokenWithBackend({
      accessToken: "valid-token",
      userEmail: "admin@example.com",
      authMeUrl: "https://api.example.com/api/v1/auth/me",
      fetchImpl: async () => {
        throw new Error("Network failure");
      },
    });

    assert.equal(result.status, "backend_unavailable");
    if (result.status === "backend_unavailable") {
      assert.equal(result.reason, undefined);
    }
  });
});
