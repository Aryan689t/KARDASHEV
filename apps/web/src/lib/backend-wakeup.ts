import { getApiUrl } from "@/services/api-client";

export const WAKEUP_RETRY_INTERVAL_MS = 5_000;
export const WAKEUP_MAX_DURATION_MS = 120_000;
export const WAKEUP_REQUEST_TIMEOUT_MS = 15_000;

export type BackendWakeupStatus =
  | "idle"
  | "waking"
  | "ready"
  | "timeout"
  | "error";

export interface BackendWakeupState {
  status: BackendWakeupStatus;
  message: string | null;
  attempt: number;
}

export interface BackendWakeupDeps {
  healthUrl?: string;
  fetchImpl?: typeof fetch;
  retryIntervalMs?: number;
  maxDurationMs?: number;
  requestTimeoutMs?: number;
  now?: () => number;
  setTimeoutImpl?: typeof setTimeout;
  clearTimeoutImpl?: typeof clearTimeout;
  onStateChange: (state: BackendWakeupState) => void;
}

export function isRetryableWakeupStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

export function isValidHealthResponse(status: number, body: unknown): boolean {
  if (status < 200 || status >= 300) return false;
  if (!body || typeof body !== "object") return false;
  const record = body as { success?: unknown; data?: { status?: unknown } };
  return record.success === true && record.data?.status === "ok";
}

export function createBackendWakeupController(deps: BackendWakeupDeps) {
  const healthUrl = deps.healthUrl ?? getApiUrl("/health");
  const fetchImpl = deps.fetchImpl ?? fetch;
  const retryIntervalMs = deps.retryIntervalMs ?? WAKEUP_RETRY_INTERVAL_MS;
  const maxDurationMs = deps.maxDurationMs ?? WAKEUP_MAX_DURATION_MS;
  const requestTimeoutMs = deps.requestTimeoutMs ?? WAKEUP_REQUEST_TIMEOUT_MS;
  const now = deps.now ?? (() => Date.now());
  const setTimer = deps.setTimeoutImpl ?? setTimeout;
  const clearTimer = deps.clearTimeoutImpl ?? clearTimeout;

  let running = false;
  let disposed = false;
  let activeAbortController: AbortController | null = null;
  let retryTimerId: ReturnType<typeof setTimeout> | null = null;
  let requestTimerId: ReturnType<typeof setTimeout> | null = null;

  function clearPendingTimers() {
    if (retryTimerId !== null) {
      clearTimer(retryTimerId);
      retryTimerId = null;
    }
    if (requestTimerId !== null) {
      clearTimer(requestTimerId);
      requestTimerId = null;
    }
  }

  function finish(nextState: BackendWakeupState) {
    running = false;
    clearPendingTimers();
    activeAbortController = null;
    if (!disposed) {
      deps.onStateChange(nextState);
    }
  }

  function scheduleRetryOrTimeout(startedAt: number, attempt: number) {
    if (disposed || !running) return;

    const elapsedMs = now() - startedAt;
    const remainingMs = maxDurationMs - elapsedMs;
    if (remainingMs <= 0) {
      finish({
        status: "timeout",
        message: "Backend is taking longer than expected. Please try again.",
        attempt,
      });
      return;
    }

    deps.onStateChange({
      status: "waking",
      message: "Waking up backend...",
      attempt,
    });

    const delayMs = Math.min(retryIntervalMs, remainingMs);
    retryTimerId = setTimer(() => {
      retryTimerId = null;
      void executeAttempt(startedAt, attempt + 1);
    }, delayMs);
  }

  async function executeAttempt(startedAt: number, attempt: number) {
    if (disposed || !running) return;

    const controller = new AbortController();
    activeAbortController = controller;

    requestTimerId = setTimer(() => {
      controller.abort();
    }, requestTimeoutMs);

    try {
      const response = await fetchImpl(healthUrl, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });

      if (requestTimerId !== null) {
        clearTimer(requestTimerId);
        requestTimerId = null;
      }
      activeAbortController = null;

      if (disposed || !running) return;

      let parsedBody: unknown = null;
      try {
        parsedBody = await response.json();
      } catch {
        parsedBody = null;
      }

      if (disposed || !running) return;

      if (isValidHealthResponse(response.status, parsedBody)) {
        finish({
          status: "ready",
          message: "Backend is ready. You can now sign in.",
          attempt,
        });
        return;
      }

      if (isRetryableWakeupStatus(response.status)) {
        scheduleRetryOrTimeout(startedAt, attempt);
        return;
      }

      finish({
        status: "error",
        message: `Backend returned an unexpected error (HTTP ${response.status}). Please try again later.`,
        attempt,
      });
    } catch {
      if (requestTimerId !== null) {
        clearTimer(requestTimerId);
        requestTimerId = null;
      }
      activeAbortController = null;
      if (disposed || !running) return;
      scheduleRetryOrTimeout(startedAt, attempt);
    }
  }

  return {
    start() {
      if (disposed || running) {
        return false;
      }

      running = true;
      const startedAt = now();
      deps.onStateChange({
        status: "waking",
        message: "Waking up backend...",
        attempt: 1,
      });
      void executeAttempt(startedAt, 1);
      return true;
    },

    isRunning() {
      return running;
    },

    dispose() {
      disposed = true;
      running = false;
      clearPendingTimers();
      if (activeAbortController) {
        activeAbortController.abort();
        activeAbortController = null;
      }
    },
  };
}
