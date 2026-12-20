"use client";

import { useEffect } from "react";
import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

export default function AppError({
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
    <section className="mx-auto flex min-h-[60vh] max-w-4xl flex-col items-start justify-center px-4 py-20 sm:px-6">
      <p className="font-serif text-lg italic text-[#595959]">
        Unexpected Error
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
        Something went wrong
      </h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-[#595959]">
        We encountered an unexpected issue while loading this page. Please try
        again or return to the homepage.
      </p>
      {error.digest ? (
        <p className="mt-3 text-xs text-[#737373]">
          Reference ID: {error.digest}
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap gap-4">
        <Button type="button" size="lg" onClick={() => reset()}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Try Again</span>
        </Button>
        <Link
          href="/"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Return to Home</span>
        </Link>
      </div>
    </section>
  );
}
