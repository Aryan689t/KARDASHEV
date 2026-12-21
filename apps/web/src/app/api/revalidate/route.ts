import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";
import {
  CACHE_TAGS,
  REVALIDATION_PATHS,
  VALID_REVALIDATION_TARGETS,
  type RevalidationTarget,
} from "@/lib/cache";

export async function POST(request: Request) {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    return NextResponse.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Authentication required." },
      },
      { status: 401 }
    );
  }
  if (session.status === "unauthorized") {
    return NextResponse.json(
      {
        success: false,
        error: { code: "FORBIDDEN", message: session.message },
      },
      { status: 403 }
    );
  }
  if (session.status === "backend_unavailable") {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "BACKEND_UNAVAILABLE",
          message: "Unable to verify administrator session.",
        },
      },
      { status: 503 }
    );
  }

  let body: { targets?: unknown } | null = null;
  try {
    body = (await request.json()) as { targets?: unknown };
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_JSON", message: "Invalid JSON request body." },
      },
      { status: 400 }
    );
  }

  const rawTargets = Array.isArray(body?.targets) ? body.targets : [];
  const targets = Array.from(
    new Set(
      rawTargets.filter(
        (item): item is RevalidationTarget =>
          typeof item === "string" &&
          (VALID_REVALIDATION_TARGETS as string[]).includes(item)
      )
    )
  );

  if (targets.length === 0) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "At least one valid revalidation target is required.",
        },
      },
      { status: 400 }
    );
  }

  const revalidatedPaths = new Set<string>();
  for (const target of targets) {
    revalidateTag(CACHE_TAGS[target]);
    for (const path of REVALIDATION_PATHS[target]) {
      if (!revalidatedPaths.has(path)) {
        revalidatedPaths.add(path);
        revalidatePath(path);
      }
    }
  }

  return NextResponse.json({
    success: true,
    data: {
      revalidatedTags: targets,
      revalidatedPaths: Array.from(revalidatedPaths),
    },
  });
}
