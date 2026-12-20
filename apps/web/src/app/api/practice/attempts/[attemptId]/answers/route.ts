import { NextResponse, type NextRequest } from "next/server";
import {
  attemptTokenCookieName,
  isSameOriginRequest,
} from "@/lib/practice-attempt-cookies";
import { getApiUrl } from "@/services/api-client";

interface RouteContext {
  params: Promise<{ attemptId: string }>;
}

export async function PUT(request: NextRequest, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "CSRF_REJECTED", message: "Invalid request origin." },
      },
      { status: 403 }
    );
  }

  const { attemptId } = await context.params;
  const token = request.cookies.get(attemptTokenCookieName(attemptId))?.value;
  if (!token) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "ATTEMPT_UNAUTHORIZED",
          message: "Attempt session cookie is missing.",
        },
      },
      { status: 403 }
    );
  }

  const payload = await request.text();
  const upstream = await fetch(
    getApiUrl(`/quizzes/attempts/${encodeURIComponent(attemptId)}/answers`),
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Attempt-Token": token,
      },
      body: payload,
      cache: "no-store",
    }
  );

  const body = await upstream.json();
  return NextResponse.json(body, { status: upstream.status });
}
