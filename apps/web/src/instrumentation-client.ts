import * as Sentry from "@sentry/nextjs";
import { sanitizeFrontendSentryEvent } from "./lib/sentry";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment:
      process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || process.env.NODE_ENV,
    tracesSampleRate: 0.1,
    beforeSend: sanitizeFrontendSentryEvent,
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
