"use client";

import { useState } from "react";
import * as Sentry from "@sentry/nextjs";
import { Button } from "@/components/ui/button";

function createStagingVerificationError(): Error {
  return new Error("KARDASHEV_STAGING_SENTRY_VERIFICATION");
}

export function StagingSentryTrigger() {
  const [eventId, setEventId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sent" | "blocked">("idle");

  const isStaging = process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT === "staging";

  if (!isStaging) {
    return (
      <p className="text-sm text-red-700">
        Blocked: NEXT_PUBLIC_SENTRY_ENVIRONMENT is not set to staging.
      </p>
    );
  }

  const handleTrigger = () => {
    const verificationError = createStagingVerificationError();
    const capturedId = Sentry.captureException(verificationError);
    setEventId(capturedId);
    setStatus("sent");
  };

  return (
    <div className="space-y-3">
      <Button
        type="button"
        data-testid="trigger-staging-sentry"
        onClick={handleTrigger}
      >
        Trigger Staging Sentry Test
      </Button>
      {status === "sent" ? (
        <p className="text-sm text-emerald-700" data-testid="sentry-event-id">
          Sent controlled exception (Event ID: {eventId || "queued"})
        </p>
      ) : null}
    </div>
  );
}
