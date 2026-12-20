import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { NextRequest } from "next/server";
import { isSameOriginRequest } from "./practice-attempt-cookies";

function mockNextRequest(headersInit: Record<string, string>): NextRequest {
  return {
    headers: new Headers(headersInit),
  } as unknown as NextRequest;
}

describe("isSameOriginRequest", () => {
  it("accepts matching direct host and origin", () => {
    const req = mockNextRequest({
      host: "localhost:3000",
      origin: "http://localhost:3000",
    });
    assert.equal(isSameOriginRequest(req), true);
  });

  it("prefers valid x-forwarded-host over internal host behind reverse proxy", () => {
    const req = mockNextRequest({
      host: "internal-render-host:10000",
      "x-forwarded-host": "kardashev.academy",
      origin: "https://kardashev.academy",
    });
    assert.equal(isSameOriginRequest(req), true);
  });

  it("rejects mismatched origin, missing origin/referer, and malformed forwarded hosts", () => {
    assert.equal(
      isSameOriginRequest(
        mockNextRequest({
          host: "kardashev.academy",
          origin: "https://evil.example",
        })
      ),
      false
    );

    assert.equal(
      isSameOriginRequest(
        mockNextRequest({
          host: "kardashev.academy",
        })
      ),
      false
    );

    assert.equal(
      isSameOriginRequest(
        mockNextRequest({
          host: "kardashev.academy",
          "x-forwarded-host": "evil.example@kardashev.academy",
          origin: "https://kardashev.academy",
        })
      ),
      false
    );
  });
});
