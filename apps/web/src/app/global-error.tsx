"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#fafafa] text-[#0a0a0a] antialiased">
        <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-start justify-center px-6 py-20">
          <p className="text-sm uppercase tracking-wider text-[#595959]">
            Application Error
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Something went wrong
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#595959]">
            An unexpected error occurred. Please try again.
          </p>
          {error.digest ? (
            <p className="mt-3 text-xs text-[#737373]">
              Reference ID: {error.digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => reset()}
            className="mt-8 inline-flex items-center rounded-md bg-[#0a0a0a] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#262626]"
          >
            Try Again
          </button>
        </main>
      </body>
    </html>
  );
}
