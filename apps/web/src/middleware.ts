import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  parseSupabaseMiddlewareEnv,
  resolveAdminMiddlewareRedirect,
} from "@/lib/supabase/middleware-helpers";

function redirectTo(request: NextRequest, pathname: string): NextResponse {
  const targetUrl = request.nextUrl.clone();
  targetUrl.pathname = pathname;
  return NextResponse.redirect(targetUrl);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const envConfig = parseSupabaseMiddlewareEnv(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  if (!envConfig) {
    const fallbackRedirect = resolveAdminMiddlewareRedirect(pathname, false);
    return fallbackRedirect
      ? redirectTo(request, fallbackRedirect)
      : NextResponse.next();
  }

  let response = NextResponse.next({
    request,
  });

  try {
    const supabase = createServerClient(envConfig.url, envConfig.anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options: CookieOptions;
          }[]
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const redirectPath = resolveAdminMiddlewareRedirect(
      pathname,
      Boolean(user)
    );
    if (redirectPath) {
      return redirectTo(request, redirectPath);
    }

    return response;
  } catch (error) {
    console.error(
      "[admin-middleware] Session verification failed:",
      error instanceof Error ? error.name : "UnknownError"
    );
    const failClosedRedirect = resolveAdminMiddlewareRedirect(pathname, false);
    return failClosedRedirect
      ? redirectTo(request, failClosedRedirect)
      : NextResponse.next();
  }
}

export const config = {
  matcher: ["/admin/:path*"],
};
