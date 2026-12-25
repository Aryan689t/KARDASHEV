"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  createBackendWakeupController,
  type BackendWakeupState,
} from "@/lib/backend-wakeup";

const INITIAL_STATE: BackendWakeupState = {
  status: "idle",
  message: null,
  attempt: 0,
};

export function BackendWakeupCard() {
  const [state, setState] = useState<BackendWakeupState>(INITIAL_STATE);
  const controllerRef = useRef<ReturnType<
    typeof createBackendWakeupController
  > | null>(null);

  useEffect(() => {
    const controller = createBackendWakeupController({
      onStateChange: setState,
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  const isWaking = state.status === "waking";
  const canRetry = state.status === "timeout" || state.status === "error";

  function handleWakeUp() {
    controllerRef.current?.start();
  }

  return (
    <div className="mt-4 border border-kardashev-black/15 bg-kardashev-offwhite p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <Server
          className="mt-0.5 h-4 w-4 shrink-0 text-kardashev-black"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base font-semibold tracking-tight text-kardashev-black">
            Backend unavailable?
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#595959]">
            The server may take up to a minute or longer to start after
            inactivity.
          </p>
        </div>
      </div>

      {state.status === "ready" && state.message && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2 border border-emerald-700 bg-emerald-50 p-3 text-xs text-emerald-800"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>{state.message}</span>
        </div>
      )}

      {state.status === "waking" && state.message && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 border border-kardashev-black/15 bg-kardashev-white p-3 text-xs text-kardashev-black"
        >
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin"
            aria-hidden="true"
          />
          <span>
            {state.message} (Attempt {state.attempt})
          </span>
        </div>
      )}

      {(state.status === "timeout" || state.status === "error") &&
        state.message && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 border border-red-700 bg-red-50 p-3 text-xs text-red-800"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{state.message}</span>
          </div>
        )}

      <div className="mt-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          disabled={isWaking}
          onClick={handleWakeUp}
        >
          {isWaking ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Waking Up Backend...</span>
            </>
          ) : canRetry ? (
            <span>Retry Wake Up</span>
          ) : (
            <span>Wake Up Backend</span>
          )}
        </Button>
      </div>
    </div>
  );
}
