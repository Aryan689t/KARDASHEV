import type { RevalidationTarget } from "@/lib/cache";

export interface TriggerRevalidationOptions {
  fetchImpl?: typeof fetch;
  isDevelopment?: boolean;
  skipBrowserCheck?: boolean;
}

/**
 * Best-effort client-side trigger for Next.js on-demand cache revalidation
 * after an authenticated admin CMS mutation succeeds.
 *
 * Failures are intentionally swallowed so an already-persisted CMS mutation
 * is never masked; time-based ISR revalidation serves as the fallback.
 */
export async function triggerPublicRevalidation(
  targets: RevalidationTarget[],
  options?: TriggerRevalidationOptions
): Promise<void> {
  if (
    (!options?.skipBrowserCheck && typeof window === "undefined") ||
    targets.length === 0
  ) {
    return;
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const isDev =
    options?.isDevelopment ?? process.env.NODE_ENV === "development";

  try {
    const res = await fetchFn("/api/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targets }),
      credentials: "same-origin",
      keepalive: true,
    });

    if (!res.ok && isDev) {
      console.warn(
        `[revalidate] On-demand cache revalidation returned status ${res.status} for targets: ${targets.join(", ")}`
      );
    }
  } catch {
    if (isDev) {
      console.warn(
        `[revalidate] On-demand cache revalidation request failed for targets: ${targets.join(", ")}`
      );
    }
    // Non-fatal: ISR TTL handles eventual consistency if on-demand trigger fails.
  }
}
