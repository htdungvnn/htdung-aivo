import { useCallback, useEffect, useState } from "react";

import type { ReferralSummary } from "@aivo/types";
import { referralCodeSchema } from "@aivo/validation";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { BillingApiError, getReferral, redeemReferral } from "../api";

/** The answer of a redemption, for the screen to put into words. */
export type RedeemOutcome =
  | { kind: "redeemed" }
  | { kind: "invalidFormat" }
  | { kind: "refused"; code: string };

/**
 * Read a code the user typed.
 *
 * @returns The code in capitals, or `null` when it is not eight letters and
 *   digits.
 */
export function parseReferralCode(value: string): string | null {
  const parsed = referralCodeSchema.safeParse(value);

  return parsed.success ? parsed.data : null;
}

export type ReferralState = {
  summary: ReferralSummary | null;
  isLoading: boolean;
  hasError: boolean;
  isRedeeming: boolean;
  reload: () => void;
  redeem: (code: string) => Promise<RedeemOutcome>;
};

/**
 * The referral program of the signed in user.
 *
 * The rules and the numbers come from the server; the hook only reads them
 * and sends the code of a friend.
 */
export function useReferral(): ReferralState {
  const { getToken } = useAuth();

  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;

    void (async () => {
      setIsLoading(true);
      setHasError(false);

      try {
        const token = await getToken();
        if (!token) {
          throw new Error("No session.");
        }
        const result = await getReferral(token);
        if (active) {
          setSummary(result);
        }
      } catch {
        if (active) {
          setHasError(true);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [getToken, reloadToken]);

  const reload = useCallback(() => setReloadToken((value) => value + 1), []);

  const redeem = useCallback(
    async (value: string): Promise<RedeemOutcome> => {
      const code = parseReferralCode(value);
      if (code === null) {
        return { kind: "invalidFormat" };
      }

      setIsRedeeming(true);
      try {
        const token = await getToken();
        if (!token) {
          return { kind: "refused", code: "SESSION_INVALID" };
        }
        setSummary(await redeemReferral(token, code));
        return { kind: "redeemed" };
      } catch (caught) {
        return {
          kind: "refused",
          code:
            caught instanceof BillingApiError
              ? caught.code
              : "BILLING_INTERNAL_ERROR",
        };
      } finally {
        setIsRedeeming(false);
      }
    },
    [getToken],
  );

  return { summary, isLoading, hasError, isRedeeming, reload, redeem };
}
