import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getApiUrl } from "@/services/api-client";

export interface VerifiedAdminProfile {
  userId: string;
  email?: string;
  fullName: string;
  role: "educator" | "technical_admin";
}

export type AdminSessionResult =
  | { status: "unauthenticated" }
  | { status: "unauthorized"; message: string }
  | { status: "backend_unavailable"; email?: string; reason?: string }
  | { status: "authenticated"; admin: VerifiedAdminProfile; accessToken: string };

export async function verifyAdminTokenWithBackend(params: {
  accessToken: string;
  userEmail?: string;
  fetchImpl?: typeof fetch;
  authMeUrl?: string;
}): Promise<AdminSessionResult> {
  const fetchFn = params.fetchImpl ?? fetch;
  const url = params.authMeUrl ?? getApiUrl("/auth/me");

  try {
    const response = await fetchFn(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
      },
      cache: "no-store",
    });

    if (response.status === 401 || response.status === 403) {
      return {
        status: "unauthorized",
        message:
          "Your account is not authorized or active in the administrator directory.",
      };
    }

    if (!response.ok) {
      let reason: string | undefined;
      try {
        const errBody = (await response.json()) as {
          error?: { code?: string };
        };
        if (errBody?.error?.code === "AUTH_NOT_CONFIGURED") {
          reason =
            "The Express API is reachable, but Supabase Auth is not configured on the backend server (check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY).";
        }
      } catch {
        // Ignore non-JSON error bodies
      }
      return {
        status: "backend_unavailable",
        email: params.userEmail,
        reason,
      };
    }

    const body = (await response.json()) as {
      success: boolean;
      data?: VerifiedAdminProfile;
    };

    if (!body.success || !body.data) {
      return {
        status: "unauthorized",
        message: "Unable to verify administrator profile.",
      };
    }

    return {
      status: "authenticated",
      admin: body.data,
      accessToken: params.accessToken,
    };
  } catch {
    return { status: "backend_unavailable", email: params.userEmail };
  }
}

export async function getVerifiedAdminSession(): Promise<AdminSessionResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { status: "unauthenticated" };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { status: "unauthenticated" };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    return { status: "unauthenticated" };
  }

  return verifyAdminTokenWithBackend({
    accessToken: session.access_token,
    userEmail: user.email,
  });
}
