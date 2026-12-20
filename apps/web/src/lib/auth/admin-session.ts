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
  | { status: "backend_unavailable"; email?: string }
  | { status: "authenticated"; admin: VerifiedAdminProfile; accessToken: string };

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

  try {
    const response = await fetch(getApiUrl("/auth/me"), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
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
      return { status: "backend_unavailable", email: user.email };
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
      accessToken: session.access_token,
    };
  } catch {
    return { status: "backend_unavailable", email: user.email };
  }
}
