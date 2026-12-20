export interface ShutdownServerLike {
  close: (callback: (err?: Error) => void) => void;
  closeIdleConnections?: () => void;
}

export interface GracefulShutdownDeps {
  server: ShutdownServerLike;
  disconnect: () => Promise<void>;
  exit?: (code: number) => void;
  log?: (message: string) => void;
  errorLog?: (message: string, err?: unknown) => void;
  timeoutMs?: number;
}

export const DEFAULT_SHUTDOWN_TIMEOUT_MS = 10_000;

export function createGracefulShutdown(deps: GracefulShutdownDeps) {
  const exit = deps.exit ?? ((code: number) => process.exit(code));
  const log = deps.log ?? ((msg: string) => console.log(msg));
  const errorLog =
    deps.errorLog ?? ((msg: string, err?: unknown) => console.error(msg, err));
  const timeoutMs = deps.timeoutMs ?? DEFAULT_SHUTDOWN_TIMEOUT_MS;

  let shutdownPromise: Promise<void> | null = null;

  return function handleSignal(signal: string): Promise<void> {
    if (shutdownPromise) {
      log(
        `[kardashev-api] Received ${signal}, shutdown already in progress.`
      );
      return shutdownPromise;
    }

    shutdownPromise = new Promise<void>((resolve) => {
      log(`[kardashev-api] Received ${signal}, starting graceful shutdown...`);
      let finished = false;

      const timer = setTimeout(() => {
        if (finished) return;
        finished = true;
        errorLog(
          `[kardashev-api] Graceful shutdown timed out after ${timeoutMs}ms; forcing exit.`
        );
        exit(1);
        resolve();
      }, timeoutMs);

      if (typeof timer.unref === "function") {
        timer.unref();
      }

      deps.server.close((closeErr) => {
        void (async () => {
          let hasError = false;
          if (closeErr) {
            hasError = true;
            errorLog("[kardashev-api] Error closing HTTP server:", closeErr);
          }

          try {
            await deps.disconnect();
          } catch (disconnectErr) {
            hasError = true;
            errorLog(
              "[kardashev-api] Error disconnecting Prisma client:",
              disconnectErr
            );
          }

          if (finished) return;
          finished = true;
          clearTimeout(timer);

          if (hasError) {
            errorLog("[kardashev-api] Graceful shutdown completed with errors.");
            exit(1);
          } else {
            log("[kardashev-api] Graceful shutdown complete.");
            exit(0);
          }
          resolve();
        })();
      });

      // Close idle keep-alive connections immediately while allowing active requests to finish.
      if (typeof deps.server.closeIdleConnections === "function") {
        deps.server.closeIdleConnections();
      }
    });

    return shutdownPromise;
  };
}
