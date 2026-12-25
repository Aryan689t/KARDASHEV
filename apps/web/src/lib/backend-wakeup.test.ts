import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createBackendWakeupController,
  type BackendWakeupState,
} from "./backend-wakeup";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function flushMicrotasks() {
  for (let i = 0; i < 6; i += 1) {
    await Promise.resolve();
  }
}

describe("Backend Wake-Up Controller", () => {
  it("resolves immediately to ready on a successful first health request", async () => {
    const states: BackendWakeupState[] = [];
    let callCount = 0;

    const controller = createBackendWakeupController({
      healthUrl: "https://api.example.com/api/v1/health",
      fetchImpl: async () => {
        callCount += 1;
        return jsonResponse(200, {
          success: true,
          data: { status: "ok" },
        });
      },
      onStateChange: (s) => states.push(s),
    });

    assert.equal(controller.start(), true);
    await flushMicrotasks();

    assert.equal(callCount, 1);
    assert.equal(controller.isRunning(), false);
    assert.equal(states.at(-1)?.status, "ready");
    assert.equal(
      states.at(-1)?.message,
      "Backend is ready. You can now sign in."
    );
  });

  it("retries after an initial 502 and transitions to ready on subsequent 200", async () => {
    const states: BackendWakeupState[] = [];
    let callCount = 0;
    let fakeNow = 0;

    const controller = createBackendWakeupController({
      healthUrl: "https://api.example.com/api/v1/health",
      retryIntervalMs: 10,
      maxDurationMs: 1000,
      now: () => fakeNow,
      fetchImpl: async () => {
        callCount += 1;
        if (callCount === 1) {
          fakeNow += 5;
          return jsonResponse(502, { error: "Bad Gateway" });
        }
        return jsonResponse(200, {
          success: true,
          data: { status: "ok" },
        });
      },
      onStateChange: (s) => states.push(s),
    });

    controller.start();
    await new Promise((r) => setTimeout(r, 40));

    assert.equal(callCount, 2);
    assert.equal(states.some((s) => s.status === "waking" && s.message === "Waking up backend..."), true);
    assert.equal(states.at(-1)?.status, "ready");
    assert.equal(controller.isRunning(), false);
  });

  it("stops retrying and reports timeout after exceeding maxDurationMs", async () => {
    const states: BackendWakeupState[] = [];
    let callCount = 0;
    let fakeNow = 0;

    const controller = createBackendWakeupController({
      healthUrl: "https://api.example.com/api/v1/health",
      retryIntervalMs: 5,
      maxDurationMs: 20,
      now: () => fakeNow,
      fetchImpl: async () => {
        callCount += 1;
        fakeNow += 12;
        return jsonResponse(503, { error: "Service Unavailable" });
      },
      onStateChange: (s) => states.push(s),
    });

    controller.start();
    await new Promise((r) => setTimeout(r, 50));

    assert.equal(callCount, 2);
    assert.equal(controller.isRunning(), false);
    assert.equal(states.at(-1)?.status, "timeout");
    assert.equal(
      states.at(-1)?.message,
      "Backend is taking longer than expected. Please try again."
    );
  });

  it("retries on network failures and recovers when backend becomes reachable", async () => {
    const states: BackendWakeupState[] = [];
    let callCount = 0;

    const controller = createBackendWakeupController({
      healthUrl: "https://api.example.com/api/v1/health",
      retryIntervalMs: 10,
      maxDurationMs: 1000,
      fetchImpl: async () => {
        callCount += 1;
        if (callCount === 1) {
          throw new TypeError("Failed to fetch");
        }
        return jsonResponse(200, {
          success: true,
          data: { status: "ok" },
        });
      },
      onStateChange: (s) => states.push(s),
    });

    controller.start();
    await new Promise((r) => setTimeout(r, 40));

    assert.equal(callCount, 2);
    assert.equal(states.at(-1)?.status, "ready");
  });

  it("stops immediately without retrying on unexpected HTTP errors", async () => {
    const states: BackendWakeupState[] = [];
    let callCount = 0;

    const controller = createBackendWakeupController({
      healthUrl: "https://api.example.com/api/v1/health",
      retryIntervalMs: 10,
      maxDurationMs: 1000,
      fetchImpl: async () => {
        callCount += 1;
        return jsonResponse(500, { success: false });
      },
      onStateChange: (s) => states.push(s),
    });

    controller.start();
    await new Promise((r) => setTimeout(r, 40));

    assert.equal(callCount, 1);
    assert.equal(controller.isRunning(), false);
    assert.equal(states.at(-1)?.status, "error");
    assert.match(states.at(-1)?.message ?? "", /HTTP 500/);
  });

  it("prevents duplicate simultaneous wake-up sequences", async () => {
    let callCount = 0;
    let resolveFetch!: (res: Response) => void;

    const controller = createBackendWakeupController({
      healthUrl: "https://api.example.com/api/v1/health",
      fetchImpl: () =>
        new Promise<Response>((resolve) => {
          callCount += 1;
          resolveFetch = resolve;
        }),
      onStateChange: () => {},
    });

    assert.equal(controller.start(), true);
    assert.equal(controller.start(), false);
    assert.equal(callCount, 1);

    resolveFetch(
      jsonResponse(200, { success: true, data: { status: "ok" } })
    );
    await flushMicrotasks();
    assert.equal(controller.isRunning(), false);
  });

  it("aborts in-flight requests and cancels pending timers on dispose (unmount)", async () => {
    const states: BackendWakeupState[] = [];
    let callCount = 0;
    let abortedPending = false;
    let abortedInFlight = false;

    const controller = createBackendWakeupController({
      healthUrl: "https://api.example.com/api/v1/health",
      retryIntervalMs: 25,
      maxDurationMs: 1000,
      fetchImpl: (_input, init) => {
        callCount += 1;
        init?.signal?.addEventListener("abort", () => {
          abortedPending = true;
        });
        return Promise.resolve(jsonResponse(502, {}));
      },
      onStateChange: (s) => states.push(s),
    });

    controller.start();
    await flushMicrotasks();

    // Disposed while retry timer is pending
    controller.dispose();
    await new Promise((r) => setTimeout(r, 50));

    assert.equal(callCount, 1);
    assert.equal(controller.isRunning(), false);
    assert.equal(abortedPending, false);

    // Also verify aborting an active in-flight fetch on dispose
    const controller2 = createBackendWakeupController({
      healthUrl: "https://api.example.com/api/v1/health",
      fetchImpl: (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            abortedInFlight = true;
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
      onStateChange: () => {},
    });
    controller2.start();
    controller2.dispose();
    await flushMicrotasks();
    assert.equal(abortedInFlight, true);
  });
});
