import { notFound } from "next/navigation";
import { StagingSentryTrigger } from "./staging-sentry-trigger";

export const dynamic = "force-dynamic";

export default function StagingSentryCheckPage() {
  const isStaging =
    process.env.SENTRY_ENVIRONMENT === "staging" ||
    process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT === "staging";

  if (!isStaging) {
    notFound();
  }

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-start justify-center px-6 py-16">
      <p className="text-xs font-medium uppercase tracking-wider text-[#595959]">
        Temporary Staging Verification
      </p>
      <h1 className="mt-2 font-display text-2xl font-semibold text-kardashev-black">
        Frontend Sentry Verification
      </h1>
      <p className="mt-3 text-sm text-[#595959]">
        This temporary staging-only page sends a controlled browser exception to
        Sentry when triggered manually.
      </p>
      <div className="mt-6">
        <StagingSentryTrigger />
      </div>
    </main>
  );
}
