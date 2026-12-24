import * as Sentry from "@sentry/node";
import type { ErrorEvent, EventHint } from "@sentry/node";
import { env } from "./env";

export const REDACTED_VALUE = "[Filtered]";

const SENSITIVE_HEADER_NAMES = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "x-attempt-token",
  "x-api-key",
  "apikey",
  "x-supabase-auth",
  "proxy-authorization",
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
  "dsn",
]);

const SENSITIVE_OBJECT_KEYS = new Set([
  "password",
  "pass",
  "secret",
  "token",
  "access_token",
  "refresh_token",
  "accesstoken",
  "refreshtoken",
  "authorization",
  "cookie",
  "cookies",
  "apikey",
  "api_key",
  "service_role_key",
  "database_url",
  "direct_url",
  "attempt_token",
  "attempttoken",
  "x-attempt-token",
  "email",
  "phone",
]);

let sentryInitialized = false;

export function scrubSensitiveString(input: string): string {
  return input
    // Redact PostgreSQL connection strings (including credentials & hosts)
    .replace(/postgres(?:ql)?:\/\/[^\s"'`<>]+/gi, REDACTED_VALUE)
    // Redact Bearer tokens
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, `Bearer ${REDACTED_VALUE}`)
    // Redact JWTs (three base64url segments)
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, REDACTED_VALUE)
    // Redact key=value / key: value secrets in log/error strings
    .replace(
      /\b(password|secret|token|apikey|api_key|service_role_key|database_url)\s*([=:])\s*([^\s,;]+)/gi,
      `$1$2${REDACTED_VALUE}`
    );
}

export function sanitizeHeaders(
  headers: Record<string, string> | undefined
): Record<string, string> | undefined {
  if (!headers) return headers;
  const sanitized: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    if (SENSITIVE_HEADER_NAMES.has(key.toLowerCase())) {
      sanitized[key] = REDACTED_VALUE;
    } else {
      sanitized[key] = scrubSensitiveString(String(value));
    }
  }
  return sanitized;
}

export function sanitizeQueryString(
  query: string | Record<string, unknown> | Array<[string, string]> | undefined
): string | Record<string, unknown> | Array<[string, string]> | undefined {
  if (!query) return query;

  if (typeof query === "string") {
    const params = new URLSearchParams(query);
    for (const key of Array.from(params.keys())) {
      if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
        params.set(key, REDACTED_VALUE);
      }
    }
    return params.toString();
  }

  if (Array.isArray(query)) {
    return query.map(([key, val]): [string, string] => [
      key,
      SENSITIVE_QUERY_KEYS.has(key.toLowerCase())
        ? REDACTED_VALUE
        : scrubSensitiveString(String(val)),
    ]);
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(query)) {
    sanitized[key] = SENSITIVE_QUERY_KEYS.has(key.toLowerCase())
      ? REDACTED_VALUE
      : typeof val === "string"
        ? scrubSensitiveString(val)
        : val;
  }
  return sanitized;
}

function sanitizeRecord(
  value: unknown,
  depth = 0
): unknown {
  if (depth > 4 || value === null || value === undefined) {
    return value;
  }
  if (typeof value === "string") {
    return scrubSensitiveString(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeRecord(item, depth + 1));
  }
  if (typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_OBJECT_KEYS.has(key.toLowerCase())) {
        output[key] = REDACTED_VALUE;
      } else {
        output[key] = sanitizeRecord(val, depth + 1);
      }
    }
    return output;
  }
  return value;
}

export function sanitizeSentryEvent(
  event: ErrorEvent,
  _hint?: EventHint
): ErrorEvent | null {
  void _hint;

  if (event.request) {
    delete event.request.cookies;
    // Never forward request bodies (passwords, answers, contact forms, tokens)
    delete event.request.data;
    if (event.request.headers) {
      event.request.headers = sanitizeHeaders(event.request.headers);
    }
    if (event.request.query_string) {
      event.request.query_string = sanitizeQueryString(
        event.request.query_string
      ) as typeof event.request.query_string;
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

  if (event.extra) {
    event.extra = sanitizeRecord(event.extra) as Record<string, unknown>;
  }

  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs.map((crumb) => ({
      ...crumb,
      message: crumb.message ? scrubSensitiveString(crumb.message) : crumb.message,
      data: crumb.data
        ? (sanitizeRecord(crumb.data) as Record<string, unknown>)
        : crumb.data,
    }));
  }

  return event;
}

export function isBackendSentryEnabled(): boolean {
  return sentryInitialized;
}

export function initBackendSentry(): boolean {
  if (sentryInitialized) {
    return true;
  }
  if (!env.SENTRY_DSN || env.NODE_ENV === "test") {
    return false;
  }

  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.SENTRY_ENVIRONMENT ?? env.NODE_ENV,
    tracesSampleRate: env.SENTRY_TRACES_SAMPLE_RATE,
    beforeSend: sanitizeSentryEvent,
  });

  sentryInitialized = true;
  return true;
}

export interface BackendErrorContext {
  requestId?: string;
  method?: string;
  path?: string;
  statusCode?: number;
}

export function captureBackendException(
  error: unknown,
  context?: BackendErrorContext
): string | undefined {
  if (!sentryInitialized) {
    return undefined;
  }

  let eventId: string | undefined;
  Sentry.withScope((scope) => {
    if (context?.requestId) {
      scope.setTag("requestId", context.requestId);
    }
    if (context?.method) {
      scope.setTag("http.method", context.method);
    }
    if (context?.path) {
      scope.setTag("http.path", context.path);
    }
    if (context?.statusCode !== undefined) {
      scope.setExtra("statusCode", context.statusCode);
    }
    eventId = Sentry.captureException(error);
  });

  return eventId;
}

export async function flushBackendSentry(timeoutMs = 3000): Promise<boolean> {
  if (!sentryInitialized) {
    return false;
  }

  return Sentry.flush(timeoutMs);
}
