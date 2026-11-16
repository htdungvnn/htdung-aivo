"use client";

import { useCallback, useState } from "react";

import { paywallReason, type PaywallReason } from "@aivo/billing-content";

/**
 * The state of the paywall of a screen.
 *
 * A feature that the plan of the user does not carry, and a feature whose
 * quota of the period is exhausted, both end in the same prompt. The screen
 * asks the hook whether a failure is a paywall, and the hook answers with
 * the reason, so the screen never inspects an error code by itself.
 */
export type PaywallState = {
  /** The reason of the paywall, when the last failure was a paywall. */
  reason: PaywallReason | null;
  /**
   * Read a caught failure.
   *
   * @returns The reason of the paywall, or `null` when the failure is an
   * ordinary failure that the screen shows as an error.
   */
  read: (caught: unknown) => PaywallReason | null;
  /** Close the paywall and go back to the screen. */
  dismiss: () => void;
};

/**
 * Read the code of a failure.
 *
 * The code is read from the shape of the failure and not from its class, so
 * the hook works with the error of the API and with the error of a test
 * double alike.
 */
function codeOf(caught: unknown): string | null {
  if (typeof caught !== "object" || caught === null) {
    return null;
  }

  const code = (caught as { code?: unknown }).code;

  return typeof code === "string" ? code : null;
}

/**
 * The paywall of a screen.
 */
export function usePaywall(): PaywallState {
  const [reason, setReason] = useState<PaywallReason | null>(null);

  const read = useCallback((caught: unknown) => {
    const found = paywallReason(codeOf(caught));

    if (found === null) {
      return null;
    }

    setReason(found);

    return found;
  }, []);

  const dismiss = useCallback(() => {
    setReason(null);
  }, []);

  return { reason, read, dismiss };
}
