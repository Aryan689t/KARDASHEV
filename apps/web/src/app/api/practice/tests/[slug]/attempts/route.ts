import { NextResponse, type NextRequest } from "next/server";
import {
  activeQuizCookieName,
  attemptTokenCookieName,
  cookieSecurityOptions,
  isSameOriginRequest,
  parseAttemptHistoryCookie,
  serializeAttemptHistoryCookie,
} from "@/lib/practice-attempt-cookies";
import { getApiUrl } from "@/services/api-client";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { slug } = await context.params;
  const quizCookie = activeQuizCookieName(slug);
  const historyIds = parseAttemptHistoryCookie(
    request.cookies.get(quizCookie)?.value
  );

  if (historyIds.length === 0) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NO_ACTIVE_ATTEMPT", message: "No active attempt." },
      },
      { status: 404 }
    );
  }

  const requestedId = request.nextUrl.searchParams.get("attemptId")?.trim();
  const targetAttemptId =
    requestedId && historyIds.includes(requestedId)
      ? requestedId
      : historyIds[historyIds.length - 1];

  const token = request.cookies.get(
    attemptTokenCookieName(targetAttemptId)
  )?.value;
  if (!token) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NO_ACTIVE_ATTEMPT", message: "No attempt token." },
      },
      { status: 404 }
    );
  }

  const upstream = await fetch(
    getApiUrl(`/quizzes/attempts/${encodeURIComponent(targetAttemptId)}`),
    {
      method: "GET",
      headers: { "X-Attempt-Token": token },
      cache: "no-store",
    }
  );

  const body = (await upstream.json()) as {
    success?: boolean;
    data?: Record<string, unknown>;
    error?: unknown;
  };

  if (upstream.status === 404 || upstream.status === 403) {
    const remaining = historyIds.filter((id) => id !== targetAttemptId);
    const res = NextResponse.json(body, { status: 404 });
    res.cookies.delete(attemptTokenCookieName(targetAttemptId));
    if (remaining.length === 0) {
      res.cookies.delete(quizCookie);
    } else {
      res.cookies.set(
        quizCookie,
        serializeAttemptHistoryCookie(remaining),
        cookieSecurityOptions(60 * 60 * 24 * 7)
      );
    }
    return res;
  }

  if (upstream.ok && body.success && body.data) {
    return NextResponse.json(
      {
        success: true,
        data: {
          ...body.data,
          attemptCount: historyIds.length,
        },
      },
      { status: upstream.status }
    );
  }

  return NextResponse.json(body, { status: upstream.status });
}

export async function POST(request: NextRequest, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "CSRF_REJECTED", message: "Invalid request origin." },
      },
      { status: 403 }
    );
  }

  const { slug } = await context.params;
  const quizCookie = activeQuizCookieName(slug);
  const existingHistory = parseAttemptHistoryCookie(
    request.cookies.get(quizCookie)?.value
  );

  const upstream = await fetch(
    getApiUrl(`/quizzes/${encodeURIComponent(slug)}/attempts`),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    }
  );

  const body = (await upstream.json()) as {
    success: boolean;
    data?: {
      attemptId: string;
      attemptToken?: string;
      quiz?: { durationMinutes?: number };
      [key: string]: unknown;
    };
    error?: unknown;
  };

  if (!upstream.ok || !body.success || !body.data?.attemptToken) {
    return NextResponse.json(body, { status: upstream.status });
  }

  const { attemptToken, ...safeData } = body.data;
  const attemptId = safeData.attemptId;
  const durationMinutes = safeData.quiz?.durationMinutes ?? 60;
  const maxAge = Math.max((durationMinutes + 120) * 60, 60 * 60 * 24 * 7);
  const updatedHistory = [...existingHistory, attemptId];

  const res = NextResponse.json(
    {
      success: true,
      data: {
        ...safeData,
        attemptCount: updatedHistory.length,
      },
    },
    { status: upstream.status }
  );

  // Store the new attempt's token in its own HttpOnly cookie without overwriting previous attempt tokens
  res.cookies.set(
    attemptTokenCookieName(attemptId),
    attemptToken,
    cookieSecurityOptions(maxAge)
  );
  res.cookies.set(
    quizCookie,
    serializeAttemptHistoryCookie(updatedHistory),
    cookieSecurityOptions(maxAge)
  );
  return res;
}
