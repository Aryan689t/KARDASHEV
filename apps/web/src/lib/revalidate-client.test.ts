import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { triggerPublicRevalidation } from "./revalidate-client";

describe("triggerPublicRevalidation", () => {
  it("sends POST /api/revalidate with keepalive: true and same-origin credentials", async () => {
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;

    await triggerPublicRevalidation(["categories"], {
      skipBrowserCheck: true,
      fetchImpl: async (input, init) => {
        capturedUrl = String(input);
        capturedInit = init;
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      },
    });

    assert.equal(capturedUrl, "/api/revalidate");
    assert.equal(capturedInit?.method, "POST");
    assert.equal(capturedInit?.keepalive, true);
    assert.equal(capturedInit?.credentials, "same-origin");
    assert.equal(
      capturedInit?.body,
      JSON.stringify({ targets: ["categories"] })
    );
  });

  it("does not throw and logs warning only in development on non-2xx responses", async () => {
    const warnings: string[] = [];
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args.map(String).join(" "));
    };

    try {
      await triggerPublicRevalidation(["resources"], {
        skipBrowserCheck: true,
        isDevelopment: true,
        fetchImpl: async () => new Response("Forbidden", { status: 403 }),
      });
      assert.equal(warnings.length, 1);
      assert.match(warnings[0], /status 403/);

      await triggerPublicRevalidation(["resources"], {
        skipBrowserCheck: true,
        isDevelopment: false,
        fetchImpl: async () => new Response("Forbidden", { status: 403 }),
      });
      assert.equal(warnings.length, 1);
    } finally {
      console.warn = originalWarn;
    }
  });

  it("swallows network errors safely without throwing", async () => {
    await triggerPublicRevalidation(["articles"], {
      skipBrowserCheck: true,
      isDevelopment: false,
      fetchImpl: async () => {
        throw new Error("Network failure");
      },
    });
  });

  it("skips fetch when targets array is empty", async () => {
    let called = false;
    await triggerPublicRevalidation([], {
      skipBrowserCheck: true,
      fetchImpl: async () => {
        called = true;
        return new Response(null, { status: 200 });
      },
    });
    assert.equal(called, false);
  });
});
