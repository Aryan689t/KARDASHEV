import type { NextRequest } from "next/server";

const SAFE_HOST_HEADER_REGEX = /^[a-z0-9.-]+(?::\d{1,5})?$/;

export function attemptTokenCookieName(attemptId: string): string {
  return `kardashev_at_${attemptId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export function activeQuizCookieName(slug: string): string {
  return `kardashev_aq_${slug.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120)}`;
}

function resolveExpectedHost(headers: Headers): string | null {
  const forwardedHost = headers.get("x-forwarded-host");
  if (forwardedHost !== null) {
    const firstHop = forwardedHost.split(",")[0]?.trim().toLowerCase() ?? "";
    if (!firstHop || !SAFE_HOST_HEADER_REGEX.test(firstHop)) {
      return null;
    }
    return firstHop;
  }

  const host = headers.get("host")?.trim().toLowerCase() ?? "";
  if (!host || !SAFE_HOST_HEADER_REGEX.test(host)) {
    return null;
  }
  return host;
}

function isMatchingOriginUrl(
  rawUrl: string,
  expectedHost: string
): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    return parsed.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

export function isSameOriginRequest(request: NextRequest): boolean {
  const expectedHost = resolveExpectedHost(request.headers);
  if (!expectedHost) return false;

  const origin = request.headers.get("origin");
  if (origin) {
    return isMatchingOriginUrl(origin, expectedHost);
  }

  const referer = request.headers.get("referer");
  if (referer) {
    return isMatchingOriginUrl(referer, expectedHost);
  }

  return false;
}

export function cookieSecurityOptions(maxAgeSeconds?: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(maxAgeSeconds !== undefined ? { maxAge: maxAgeSeconds } : {}),
  };
}

export function parseAttemptHistoryCookie(rawValue?: string): string[] {
  if (!rawValue) return [];
  const trimmed = rawValue.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is string => typeof item === "string" && item.length > 0
        );
      }
    } catch {
      return [];
    }
  }

  // Backwards compatibility with single-ID cookie format
  return [trimmed];
}

export function serializeAttemptHistoryCookie(ids: string[]): string {
  const unique = [...new Set(ids)].slice(-20);
  return JSON.stringify(unique);
}
