import assert from "node:assert/strict";
import { describe, it } from "node:test";
import express from "express";
import request from "supertest";
import { createApp } from "../app";

describe("Reverse Proxy & Trust Proxy Configuration", () => {
  it("sets trust proxy to 1 hop instead of trusting all proxies", () => {
    const app = createApp();
    assert.equal(app.get("trust proxy"), 1);
  });

  it("resolves direct requests, single-hop proxied IPs, ignores spoofed leftmost hops, and handles malformed X-Forwarded-For safely", async () => {
    const app = createApp();
    const wrapper = express();
    wrapper.set("trust proxy", app.get("trust proxy"));
    wrapper.get("/_test-ip", (req, res) => {
      res.status(200).json({ ip: req.ip });
    });
    wrapper.use(app);

    // Direct request (no X-Forwarded-For)
    const directRes = await request(wrapper).get("/_test-ip");
    assert.equal(directRes.status, 200);
    assert.ok(typeof directRes.body.ip === "string" && directRes.body.ip.length > 0);

    // Single-hop Render proxy header
    const proxiedRes = await request(wrapper)
      .get("/_test-ip")
      .set("X-Forwarded-For", "203.0.113.5");
    assert.equal(proxiedRes.status, 200);
    assert.equal(proxiedRes.body.ip, "203.0.113.5");

    // Client-spoofed leftmost IP + Render-appended rightmost IP: trusts only 1 hop
    const spoofedRes = await request(wrapper)
      .get("/_test-ip")
      .set("X-Forwarded-For", "10.0.0.1, 198.51.100.42");
    assert.equal(spoofedRes.status, 200);
    assert.equal(spoofedRes.body.ip, "198.51.100.42");

    // Malformed X-Forwarded-For does not crash Express
    const malformedRes = await request(wrapper)
      .get("/_test-ip")
      .set("X-Forwarded-For", "not-an-ip-%%%, ;;");
    assert.equal(malformedRes.status, 200);
    assert.ok(typeof malformedRes.body.ip === "string");
  });
});
