import { createBrowserClient } from "@supabase/ssr";
import { parseSupabaseMiddlewareEnv } from "@/lib/supabase/middleware-helpers";

function getBrowserSupabaseConfig() {
  // Access NEXT_PUBLIC_* statically so Next.js inlines them in client bundles
  return parseSupabaseMiddlewareEnv(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}

export function isSupabaseBrowserConfigured(): boolean {
  return Boolean(getBrowserSupabaseConfig());
}

export function createSupabaseBrowserClient() {
  const config = getBrowserSupabaseConfig();
  if (!config) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) must be configured."
    );
  }

  return createBrowserClient(config.url, config.anonKey);
}
