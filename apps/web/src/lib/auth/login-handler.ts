export interface SignInResultLike {
  data: {
    session: unknown | null;
  };
  error: {
    name?: string;
    message?: string;
    status?: number;
  } | null;
}

export interface SupabaseAuthLike {
  auth: {
    signInWithPassword: (credentials: {
      email: string;
      password: string;
    }) => Promise<SignInResultLike>;
  };
}

export interface PerformAdminSignInInput {
  email: string;
  password: string;
  isConfigured: () => boolean;
  createClient: () => SupabaseAuthLike;
  onSuccessRedirect: (path: string) => void;
}

export type AdminSignInOutcome =
  | { ok: true }
  | { ok: false; error: string };

function classifySignInError(error: NonNullable<SignInResultLike["error"]>): string {
  const message = (error.message ?? "").toLowerCase();
  const status = error.status ?? 0;

  if (
    error.name === "AuthRetryableFetchError" ||
    status === 0 ||
    status >= 500 ||
    message.includes("fetch") ||
    message.includes("network")
  ) {
    return "Unable to reach the authentication service. Please check your network connection and try again.";
  }

  if (message.includes("email not confirmed")) {
    return "Your email address is not confirmed. Please contact an administrator.";
  }

  return "Invalid email or password.";
}

function classifyThrownException(error: unknown): string {
  const message =
    error instanceof Error ? error.message.toLowerCase() : "";

  if (
    message.includes("invalid url") ||
    message.includes("must be configured")
  ) {
    return "Authentication service configuration is invalid. Please verify NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.";
  }

  if (
    message.includes("fetch") ||
    message.includes("network") ||
    message.includes("timeout")
  ) {
    return "Unable to reach the authentication service. Please check your network connection and try again.";
  }

  return "Unable to sign in right now. Please try again.";
}

export async function performAdminSignIn(
  input: PerformAdminSignInInput
): Promise<AdminSignInOutcome> {
  if (!input.isConfigured()) {
    return {
      ok: false,
      error:
        "Supabase Auth environment variables are missing or invalid. Please check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  const trimmedEmail = input.email.trim();
  if (!trimmedEmail || !input.password) {
    return {
      ok: false,
      error: "Please enter both email and password.",
    };
  }

  try {
    const supabase = input.createClient();
    const { data, error: signInError } =
      await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: input.password,
      });

    if (signInError) {
      return {
        ok: false,
        error: classifySignInError(signInError),
      };
    }

    if (!data?.session) {
      return {
        ok: false,
        error:
          "Sign-in completed without an active session. Please ensure cookies are enabled and try again.",
      };
    }

    input.onSuccessRedirect("/admin");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: classifyThrownException(error),
    };
  }
}
