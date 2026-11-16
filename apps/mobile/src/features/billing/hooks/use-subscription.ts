import { useCallback, useEffect, useState } from "react";

import type {
  EntitlementsResponse,
  FeatureUsage,
  PlanPricing,
  SubscriptionPlan,
  SubscriptionResponse,
  TrialState,
} from "@aivo/types";
import {
  entitlementRows,
  paywallReason,
  subscriptionSummary,
  trialPresentation,
  usageRows,
} from "@aivo/billing-content";

import { useAuth } from "@/features/auth/hooks/use-auth";

import {
  cancelSubscription,
  getBillingPlans,
  getEntitlements,
  getSubscription,
  getTrial,
  getUsage,
  openPortal,
  restorePurchases,
  resumeSubscription,
  startCheckout,
} from "../api";

/**
 * The state of the subscription of the user.
 */
export type SubscriptionState = {
  /** The catalogue of the plans. */
  plans: PlanPricing[];
  /** The subscription of the user, when it was loaded. */
  subscription: SubscriptionResponse | null;
  /** The entitlements the server resolved for the plan of the user. */
  entitlements: EntitlementsResponse | null;
  /** The state of the trial, read from the endpoint that owns it. */
  trial: TrialState | null;
  /** The usage of the user in the current window. */
  usages: FeatureUsage[];
  /** True while the subscription is loading. */
  isLoading: boolean;
  /** True when the last load failed. */
  hasError: boolean;
  /** True while a purchase or a cancellation is running. */
  isBusy: boolean;
  /** The message the screen shows after an action. */
  notice: string | null;
  /** Load the subscription again. */
  reload: () => void;
  /** Start the checkout of a plan. */
  choosePlan: (plan: SubscriptionPlan) => Promise<void>;
  /** Cancel the subscription, or resume it when it is already cancelled. */
  toggleCancellation: () => Promise<void>;
  /** Open the portal where the subscriber manages the payment. */
  managePayment: () => Promise<void>;
  /** Restore the purchases of the user. */
  restore: () => Promise<void>;
};

/**
 * The hook of the subscription screen.
 *
 * The hook owns the loading, the empty and the error states, so the screen
 * itself stays thin. It never decides whether a feature is available and
 * never prices a plan: every number comes from the server.
 */
export function useSubscription(): SubscriptionState {
  const { getToken } = useAuth();

  const [plans, setPlans] = useState<PlanPricing[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionResponse | null>(
    null,
  );
  const [entitlements, setEntitlements] =
    useState<EntitlementsResponse | null>(null);
  const [trial, setTrial] = useState<TrialState | null>(null);
  const [usages, setUsages] = useState<FeatureUsage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const load = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      setIsLoading(false);
      setHasError(true);

      return;
    }

    setIsLoading(true);
    setHasError(false);

    try {
      const [planList, current, allowed, trialState, usage] = await Promise.all([
        getBillingPlans(),
        getSubscription(token),
        getEntitlements(token),
        getTrial(token),
        getUsage(token),
      ]);

      setPlans(planList.plans);
      setSubscription(current);
      setEntitlements(allowed);
      setTrial(trialState);
      setUsages(usage.usages);
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    // The load is kicked off from the effect on purpose: the screen reads the
    // state and never owns the promise. The timer keeps the state change out
    // of the render pass of the effect.
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  const reload = useCallback(() => {
    setReloadToken((value) => value + 1);
  }, []);

  const choosePlan = useCallback(
    async (plan: SubscriptionPlan) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setIsBusy(true);
      setNotice(null);

      try {
        const result = await startCheckout(token, plan, "MONTHLY");

        setSubscription(result);
      } catch (error) {
        const code =
          error instanceof Error && "code" in error
            ? String((error as { code: unknown }).code)
            : null;

        // The two codes of the paywall are named here, so the screen never
        // builds the prompt from the message of the server.
        const reason = paywallReason(code);

        setNotice(
          reason === "quotaExceeded"
            ? "BILLING_QUOTA_EXCEEDED"
            : reason === "featureLocked"
              ? "BILLING_FEATURE_LOCKED"
              : (code ?? "BILLING_INTERNAL_ERROR"),
        );
      } finally {
        setIsBusy(false);
      }
    },
    [getToken],
  );

  const toggleCancellation = useCallback(async () => {
    const token = await getToken();

    if (!token || !subscription?.subscription) {
      return;
    }

    setIsBusy(true);
    setNotice(null);

    try {
      const result = subscription.subscription.cancelAtPeriodEnd
        ? await resumeSubscription(token)
        : await cancelSubscription(token);

      setSubscription(result);
    } catch {
      setNotice("BILLING_INTERNAL_ERROR");
    } finally {
      setIsBusy(false);
    }
  }, [getToken, subscription]);

  const managePayment = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      return;
    }

    setIsBusy(true);
    setNotice(null);

    try {
      const result = await openPortal(token);

      setSubscription(result);
    } catch (error) {
      const code =
        error instanceof Error && "code" in error
          ? String((error as { code: unknown }).code)
          : null;

      setNotice(code ?? "BILLING_INTERNAL_ERROR");
    } finally {
      setIsBusy(false);
    }
  }, [getToken]);

  const restore = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      return;
    }

    setIsBusy(true);
    setNotice(null);

    try {
      const result = await restorePurchases(token);

      setSubscription(result);
    } catch (error) {
      const code =
        error instanceof Error && "code" in error
          ? String((error as { code: unknown }).code)
          : null;

      setNotice(code ?? "BILLING_INTERNAL_ERROR");
    } finally {
      setIsBusy(false);
    }
  }, [getToken]);

  return {
    plans,
    subscription,
    entitlements,
    trial,
    usages,
    isLoading,
    hasError,
    isBusy,
    notice,
    reload,
    choosePlan,
    toggleCancellation,
    managePayment,
    restore,
  };
}

/**
 * The summary of the subscription, as the screen shows it.
 *
 * The helper lives here so the screen never has to know that the summary
 * comes from the shared package.
 */
export function subscriptionSummaryOf(state: SubscriptionState) {
  return subscriptionSummary(state.subscription);
}

/**
 * The state of the trial, as the screen shows it.
 *
 * The dedicated endpoint owns the trial, so its answer is the one the screen
 * shows. The trial of the subscription is only the fallback for a server
 * that did not answer the dedicated endpoint.
 */
export function trialPresentationOf(state: SubscriptionState) {
  return trialPresentation(state.trial ?? state.subscription?.trial ?? null);
}

/**
 * The rows of the matrix of the entitlements.
 */
export function entitlementRowsOf(state: SubscriptionState) {
  return entitlementRows(state.entitlements?.entitlements ?? []);
}

/**
 * The rows of the usage of the period.
 */
export function usageRowsOf(state: SubscriptionState) {
  return usageRows(state.usages);
}
