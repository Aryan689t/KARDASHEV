import type { ErrorEvent } from "@sentry/nextjs";

const REDACTED_VALUE = "[Filtered]";

const SENSITIVE_HEADER_NAMES = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "x-attempt-token",
  "x-api-key",
  "apikey",
]);

const SENSITIVE_QUERY_KEYS = new Set([
  "token",
  "access_token",
  "refresh_token",
  "code",
  "password",
  "secret",
  "apikey",
  "api_key",
  "key",
]);

function scrubSensitiveString(input: string): string {
  return input
    .replace(/postgres(?:ql)?:\/\/[^\s"'`<>]+/gi, REDACTED_VALUE)
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, `Bearer ${REDACTED_VALUE}`)
    .replace(
      /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
      REDACTED_VALUE
    );
}

export function sanitizeFrontendSentryEvent(event: ErrorEvent): ErrorEvent | null {
  if (event.request) {
    delete event.request.cookies;
    delete event.request.data;

    if (event.request.headers) {
      const sanitizedHeaders: Record<string, string> = {};
      for (const [key, val] of Object.entries(event.request.headers)) {
        sanitizedHeaders[key] = SENSITIVE_HEADER_NAMES.has(key.toLowerCase())
          ? REDACTED_VALUE
          : scrubSensitiveString(String(val));
      }
      event.request.headers = sanitizedHeaders;
    }

    if (typeof event.request.query_string === "string") {
      const params = new URLSearchParams(event.request.query_string);
      for (const key of Array.from(params.keys())) {
        if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
          params.set(key, REDACTED_VALUE);
        }
      }
      event.request.query_string = params.toString();
    }

    if (event.request.url) {
      event.request.url = scrubSensitiveString(event.request.url);
    }
  }

  if (event.user) {
    delete event.user.email;
    delete event.user.ip_address;
    delete event.user.username;
  }

  if (event.message) {
    event.message = scrubSensitiveString(event.message);
  }

  if (event.exception?.values) {
    for (const ex of event.exception.values) {
      if (ex.value) {
        ex.value = scrubSensitiveString(ex.value);
      }
    }
  }

  return event;
}
