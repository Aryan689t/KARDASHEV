import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { performAdminSignIn } from "./login-handler";

describe("Admin Login Flow (performAdminSignIn)", () => {
  it("redirects to /admin on valid credentials and persisted session", async () => {
    let redirectedTo: string | null = null;
    const outcome = await performAdminSignIn({
      email: " admin@example.com ",
      password: "secret-password",
      isConfigured: () => true,
      createClient: () => ({
        auth: {
          async signInWithPassword({ email }) {
            assert.equal(email, "admin@example.com");
            return {
              data: { session: { access_token: "token" } },
              error: null,
            };
          },
        },
      }),
      onSuccessRedirect: (path) => {
        redirectedTo = path;
      },
    });

    assert.deepEqual(outcome, { ok: true });
    assert.equal(redirectedTo, "/admin");
  });

  it("returns invalid credentials message without redirecting", async () => {
    let redirected = false;
    const outcome = await performAdminSignIn({
      email: "admin@example.com",
      password: "wrong",
      isConfigured: () => true,
      createClient: () => ({
        auth: {
          async signInWithPassword() {
            return {
              data: { session: null },
              error: {
                name: "AuthApiError",
                message: "Invalid login credentials",
                status: 400,
              },
            };
          },
        },
      }),
      onSuccessRedirect: () => {
        redirected = true;
      },
    });

    assert.equal(outcome.ok, false);
    if (!outcome.ok) {
      assert.equal(outcome.error, "Invalid email or password.");
    }
    assert.equal(redirected, false);
  });

  it("returns safe configuration error when Supabase env is missing or invalid", async () => {
    const outcome = await performAdminSignIn({
      email: "admin@example.com",
      password: "secret",
      isConfigured: () => false,
      createClient: () => {
        throw new Error("Should not be called");
      },
      onSuccessRedirect: () => {},
    });

    assert.equal(outcome.ok, false);
    if (!outcome.ok) {
      assert.match(outcome.error, /environment variables are missing or invalid/i);
    }
  });

  it("handles Supabase network errors returned as AuthRetryableFetchError", async () => {
    const outcome = await performAdminSignIn({
      email: "admin@example.com",
      password: "secret",
      isConfigured: () => true,
      createClient: () => ({
        auth: {
          async signInWithPassword() {
            return {
              data: { session: null },
              error: {
                name: "AuthRetryableFetchError",
                message: "Failed to fetch",
                status: 0,
              },
            };
          },
        },
      }),
      onSuccessRedirect: () => {},
    });

    assert.equal(outcome.ok, false);
    if (!outcome.ok) {
      assert.match(outcome.error, /Unable to reach the authentication service/i);
    }
  });

  it("handles thrown network exceptions and missing session safely", async () => {
    const networkFailure = await performAdminSignIn({
      email: "admin@example.com",
      password: "secret",
      isConfigured: () => true,
      createClient: () => ({
        auth: {
          async signInWithPassword() {
            throw new TypeError("Failed to fetch");
          },
        },
      }),
      onSuccessRedirect: () => {},
    });

    assert.equal(networkFailure.ok, false);
    if (!networkFailure.ok) {
      assert.match(networkFailure.error, /Unable to reach the authentication service/i);
    }

    const noSession = await performAdminSignIn({
      email: "admin@example.com",
      password: "secret",
      isConfigured: () => true,
      createClient: () => ({
        auth: {
          async signInWithPassword() {
            return {
              data: { session: null },
              error: null,
            };
          },
        },
      }),
      onSuccessRedirect: () => {},
    });

    assert.equal(noSession.ok, false);
    if (!noSession.ok) {
      assert.match(noSession.error, /without an active session/i);
    }
  });
});
