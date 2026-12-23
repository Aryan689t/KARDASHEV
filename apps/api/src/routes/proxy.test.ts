import assert from "node:assert/strict";
import { describe, it } from "node:test";
import express from "express";
import request from "supertest";
import { createApp } from "../app";
import { createRateLimiters } from "../middleware/rateLimit";

describe("Reverse Proxy & Trust Proxy Configuration", () => {
  it("sets trust proxy to 3 hops instead of trusting all proxies", () => {
    const app = createApp();
    assert.equal(app.get("trust proxy"), 3);
  });

  it("resolves direct requests, 3-hop proxied client IPs, ignores spoofed leftmost hops, and handles malformed X-Forwarded-For safely", async () => {
    const app = createApp();
    const wrapper = express();
    wrapper.set("trust proxy", app.get("trust proxy"));
    wrapper.get("/_test-ip", (req, res) => {
      res.status(200).json({ ip: req.ip });
    });
    wrapper.use(app);

    // 1. Direct request without forwarded headers (local development)
    const directRes = await request(wrapper).get("/_test-ip");
    assert.equal(directRes.status, 200);
    assert.ok(
      typeof directRes.body.ip === "string" && directRes.body.ip.length > 0
    );

    // 2. Observed 3-hop proxy chain: [clientIp, cloudflareEdgeIp, renderIntermediateIp]
    const threeHopRes = await request(wrapper)
      .get("/_test-ip")
      .set("X-Forwarded-For", "203.0.113.5, 172.68.10.20, 10.20.30.40");
    assert.equal(threeHopRes.status, 200);
    assert.equal(threeHopRes.body.ip, "203.0.113.5");

    // 3. Spoofed leftmost X-Forwarded-For + 3 trusted proxy hops: spoofed entry must be ignored
    const spoofedRes = await request(wrapper)
      .get("/_test-ip")
      .set(
        "X-Forwarded-For",
        "10.0.0.1, 198.51.100.42, 172.68.10.20, 10.20.30.40"
      );
    assert.equal(spoofedRes.status, 200);
    assert.equal(spoofedRes.body.ip, "198.51.100.42");

    // 4. Malformed X-Forwarded-For does not crash Express
    const malformedRes = await request(wrapper)
      .get("/_test-ip")
      .set("X-Forwarded-For", "not-an-ip-%%%, ;;");
    assert.equal(malformedRes.status, 200);
    assert.ok(typeof malformedRes.body.ip === "string");
  });

  it("keys publicApiLimiter on the resolved client IP across rotating Cloudflare/Render proxy hops", async () => {
    const limiters = createRateLimiters({ publicMax: 2 });
    const app = createApp({ publicApiLimiter: limiters.publicApiLimiter });

    // Same client IP (203.0.113.99) arriving via different Cloudflare/Render proxy hops
    const r1 = await request(app)
      .get("/api/v1/does-not-exist")
      .set("X-Forwarded-For", "203.0.113.99, 172.68.10.1, 10.20.30.1");
    assert.equal(r1.status, 404);
    assert.equal(r1.headers["ratelimit-remaining"], "1");

    const r2 = await request(app)
      .get("/api/v1/does-not-exist")
      .set("X-Forwarded-For", "203.0.113.99, 172.68.10.2, 10.20.30.2");
    assert.equal(r2.status, 404);
    assert.equal(r2.headers["ratelimit-remaining"], "0");

    // Third request from the same client IP must be rate-limited even with rotating proxy hops
    const r3 = await request(app)
      .get("/api/v1/does-not-exist")
      .set("X-Forwarded-For", "203.0.113.99, 172.68.10.3, 10.20.30.3");
    assert.equal(r3.status, 429);
    assert.equal(r3.body.error.code, "RATE_LIMIT_EXCEEDED");

    // A different client IP must still have its own independent bucket
    const otherClient = await request(app)
      .get("/api/v1/does-not-exist")
      .set("X-Forwarded-For", "198.51.100.77, 172.68.10.3, 10.20.30.3");
    assert.equal(otherClient.status, 404);
    assert.equal(otherClient.headers["ratelimit-remaining"], "1");
  });
});
