import { useCallback, useEffect, useState } from "react";

import type {
  FeatureUsage,
  PlanPricing,
  SubscriptionPlan,
  SubscriptionResponse,
} from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import {
  cancelSubscription,
  getBillingPlans,
  getSubscription,
  getUsage,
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
      const [planList, current, usage] = await Promise.all([
        getBillingPlans(),
        getSubscription(token),
        getUsage(token),
      ]);

      setPlans(planList.plans);
      setSubscription(current);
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
        setNotice(
          error instanceof Error && "code" in error
            ? String((error as { code: unknown }).code)
            : "BILLING_INTERNAL_ERROR",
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

  return {
    plans,
    subscription,
    usages,
    isLoading,
    hasError,
    isBusy,
    notice,
    reload,
    choosePlan,
    toggleCancellation,
  };
}
