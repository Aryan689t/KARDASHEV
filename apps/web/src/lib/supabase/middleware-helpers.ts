export interface SupabaseMiddlewareEnv {
  url: string;
  anonKey: string;
}

function stripSurroundingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function parseSupabaseMiddlewareEnv(
  rawUrl: string | undefined,
  rawAnonKey: string | undefined
): SupabaseMiddlewareEnv | null {
  if (!rawUrl || !rawAnonKey) {
    return null;
  }

  const url = stripSurroundingQuotes(rawUrl);
  const anonKey = stripSurroundingQuotes(rawAnonKey);

  if (!url || !anonKey) {
    return null;
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return { url: parsed.toString().replace(/\/$/, ""), anonKey };
  } catch {
    return null;
  }
}

export function resolveAdminMiddlewareRedirect(
  pathname: string,
  hasAuthenticatedUser: boolean
): string | null {
  if (!pathname.startsWith("/admin")) {
    return null;
  }

  const isLoginRoute = pathname === "/admin/login";

  if (!hasAuthenticatedUser && !isLoginRoute) {
    return "/admin/login";
  }

  if (hasAuthenticatedUser && isLoginRoute) {
    return "/admin";
  }

  return null;
}
