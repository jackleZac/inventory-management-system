"use client";

import { useEffect, useState } from "react";
import { checkActivation } from "../actions";
import { buttonVariants } from "@/components/ui/button";

type Phase = "waiting" | "ready" | "timeout" | "unknown";

export function ActivationStatus({
  sessionId,
  loginUrl,
}: {
  sessionId: string;
  loginUrl: string;
}) {
  const [phase, setPhase] = useState<Phase>("waiting");

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      for (let attempt = 0; attempt < 30 && !cancelled; attempt++) {
        const status = await checkActivation(sessionId);
        if (cancelled) return;

        if (status === "active") return setPhase("ready");
        if (status === "unknown") return setPhase("unknown");

        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
      if (!cancelled) setPhase("timeout");
    }

    poll();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  return (
    <div className="rounded-xl border bg-white p-8 text-center space-y-4">
      {phase === "waiting" && (
        <>
          <h1 className="text-2xl font-bold text-gray-800">Setting up your account...</h1>
          <p className="text-gray-600">
            Your payment details were received. This usually takes a few seconds.
          </p>
        </>
      )}

      {phase === "ready" && (
        <>
          <h1 className="text-2xl font-bold text-gray-800">Your account is ready</h1>
          <p className="text-gray-600">
            Your free trial has started. Log in with the username and password you just chose.
          </p>
          <a href={loginUrl} className={buttonVariants()}>
            Go to login
          </a>
        </>
      )}

      {phase === "timeout" && (
        <>
          <h1 className="text-2xl font-bold text-gray-800">Still setting things up</h1>
          <p className="text-gray-600">
            This is taking longer than usual. Try logging in in a minute. If it still says payment
            is incomplete, contact support.
          </p>
          <a href={loginUrl} className={buttonVariants({ variant: "outline" })}>
            Go to login
          </a>
        </>
      )}

      {phase === "unknown" && (
        <>
          <h1 className="text-2xl font-bold text-gray-800">We couldn&apos;t find this signup</h1>
          <p className="text-gray-600">
            The checkout may have expired. Please start again.
          </p>
          <a href="/pricing" className={buttonVariants()}>
            Back to pricing
          </a>
        </>
      )}
    </div>
  );
}