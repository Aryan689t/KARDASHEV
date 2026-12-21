import type { Instrumentation } from "next";

const hasDsn = Boolean(
  process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN
);

export async function register() {
  if (!hasDsn) {
    return;
  }

  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("../sentry.server.config");
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("../sentry.edge.config");
  }
}

export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context
) => {
  if (!hasDsn) {
    return;
  }
  const Sentry = await import("@sentry/nextjs");
  return Sentry.captureRequestError(err, request, context);
};
