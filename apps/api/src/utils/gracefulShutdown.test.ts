import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createGracefulShutdown } from "./gracefulShutdown";

describe("Graceful Shutdown Handler", () => {
  it("closes idle connections, waits for server.close, disconnects Prisma, and exits with 0", async () => {
    let closeCalls = 0;
    let idleClosed = 0;
    let disconnectCalls = 0;
    const exitCodes: number[] = [];

    const shutdown = createGracefulShutdown({
      server: {
        close(cb) {
          closeCalls += 1;
          setTimeout(() => cb(), 10);
        },
        closeIdleConnections() {
          idleClosed += 1;
        },
      },
      disconnect: async () => {
        disconnectCalls += 1;
      },
      exit: (code) => {
        exitCodes.push(code);
      },
      log: () => {},
      errorLog: () => {},
    });

    await shutdown("SIGTERM");

    assert.equal(closeCalls, 1);
    assert.equal(idleClosed, 1);
    assert.equal(disconnectCalls, 1);
    assert.deepEqual(exitCodes, [0]);
  });

  it("ignores duplicate shutdown signals while shutdown is in progress", async () => {
    let closeCalls = 0;
    let disconnectCalls = 0;
    const exitCodes: number[] = [];

    const shutdown = createGracefulShutdown({
      server: {
        close(cb) {
          closeCalls += 1;
          setTimeout(() => cb(), 20);
        },
      },
      disconnect: async () => {
        disconnectCalls += 1;
      },
      exit: (code) => {
        exitCodes.push(code);
      },
      log: () => {},
      errorLog: () => {},
    });

    await Promise.all([shutdown("SIGTERM"), shutdown("SIGINT")]);

    assert.equal(closeCalls, 1);
    assert.equal(disconnectCalls, 1);
    assert.deepEqual(exitCodes, [0]);
  });

  it("forces exit(1) when shutdown exceeds the timeout fallback", async () => {
    const exitCodes: number[] = [];

    const shutdown = createGracefulShutdown({
      server: {
        close() {
          // Intentionally never invoke callback to simulate stuck connection
        },
      },
      disconnect: async () => {},
      exit: (code) => {
        exitCodes.push(code);
      },
      timeoutMs: 30,
      log: () => {},
      errorLog: () => {},
    });

    await shutdown("SIGTERM");

    assert.deepEqual(exitCodes, [1]);
  });

  it("exits with 1 when Prisma disconnect throws an error", async () => {
    const exitCodes: number[] = [];

    const shutdown = createGracefulShutdown({
      server: {
        close(cb) {
          cb();
        },
      },
      disconnect: async () => {
        throw new Error("Disconnect failed");
      },
      exit: (code) => {
        exitCodes.push(code);
      },
      log: () => {},
      errorLog: () => {},
    });

    await shutdown("SIGINT");

    assert.deepEqual(exitCodes, [1]);
  });
});
