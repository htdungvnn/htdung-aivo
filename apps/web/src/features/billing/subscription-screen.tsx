"use client";

import { useCallback, useEffect, useState } from "react";

import type {
  FeatureUsage,
  PlanPricing,
  SubscriptionPlan,
  SubscriptionResponse,
  TrialState,
} from "@aivo/types";
import { subscriptionFeatureKey, subscriptionPlanTaglineKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import {
  cancelSubscription,
  getBillingPlans,
  getSubscription,
  getUsage,
  resumeSubscription,
  startCheckout,
} from "./api";
import { formatPrice, planLabel } from "./view-model";

/**
 * The subscription screen of AIVO.
 *
 * The screen shows what the server decided: the plan the user has right now,
 * the entitlements of that plan and the usage of the period. The prices come
 * from the catalogue of the API, so a price is never written twice.
 *
 * The purchase itself is not implemented yet: AIVO has no payment provider
 * configured, so the checkout answers with `BILLING_PROVIDER_UNAVAILABLE` and
 * the screen says so instead of pretending to charge a card.
 */
type LoadState = "loading" | "ready" | "error";

export function SubscriptionScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [plans, setPlans] = useState<PlanPricing[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionResponse | null>(
    null,
  );
  const [usages, setUsages] = useState<FeatureUsage[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [busyPlan, setBusyPlan] = useState<SubscriptionPlan | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void Promise.all([getBillingPlans(), getSubscription(), getUsage()])
      .then(([planList, current, usage]) => {
        if (!active) {
          return;
        }

        setPlans(planList.plans);
        setSubscription(current);
        setUsages(usage.usages);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setErrorMessage(failureMessage(caught, "subscription.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  const choosePlan = useCallback(
    async (plan: SubscriptionPlan) => {
      setBusyPlan(plan);
      setNoticeMessage(null);
      setErrorMessage(null);

      try {
        const result = await startCheckout(plan, "MONTHLY");
        setSubscription(result);
      } catch (caught) {
        const code =
          caught instanceof Error && "code" in caught
            ? String((caught as { code: unknown }).code)
            : null;

        setNoticeMessage(
          code === "BILLING_PROVIDER_UNAVAILABLE"
            ? t("subscription.provider.unavailable")
            : t("subscription.error.internal"),
        );
      } finally {
        setBusyPlan(null);
      }
    },
    [failureMessage],
  );

  const toggleCancellation = useCallback(async () => {
    if (!subscription?.subscription) {
      return;
    }

    setNoticeMessage(null);
    setErrorMessage(null);

    try {
      const result = subscription.subscription.cancelAtPeriodEnd
        ? await resumeSubscription()
        : await cancelSubscription();

      setSubscription(result);
    } catch {
      setNoticeMessage(t("subscription.error.internal"));
    }
  }, [subscription, failureMessage]);

  if (loadState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("subscription.loading")}</p>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold text-ink">
            {t("subscription.loadFailed")}
          </h1>
          {errorMessage !== t("subscription.loadFailed") ? (
            <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
              {errorMessage}
            </p>
          ) : null}
          <button
            className="mt-8 rounded-full bg-brand-surface px-7 py-4 text-base font-semibold text-white"
            onClick={() => load()}
            type="button"
          >
            {t("subscription.retry")}
          </button>
        </div>
      </div>
    );
  }

  const trial: TrialState | null = subscription?.trial ?? null;
  const currentPlan = subscription?.effectivePlan ?? "FREE";
  const metered = usages.filter((usage) => usage.limit !== null);

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("subscription.title")}
          </h1>
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {t("subscription.subtitle")}
          </p>
        </header>

        {trial?.active ? (
          <section
            className="rounded-[var(--radius-panel)] border border-brand/30 bg-brand/10 p-6"
            data-testid="subscription-trial"
          >
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t("subscription.trial.title")}
            </h2>
            <p className="mt-2 text-[1.0625rem] font-semibold text-ink">
              {t("subscription.trial.active", {
                days: trial.daysRemaining ?? 0,
              })}
            </p>
          </section>
        ) : null}

        {noticeMessage ? (
          <p
            className="rounded-[var(--radius-card)] bg-mist px-4 py-3 text-sm text-muted"
            data-testid="subscription-notice"
            role="status"
          >
            {noticeMessage}
          </p>
        ) : null}

        <section
          className="grid gap-4 sm:grid-cols-3"
          data-testid="subscription-plans"
        >
          {plans.map((plan) => {
            const isCurrent = plan.plan === currentPlan;

            return (
              <article
                className={
                  isCurrent
                    ? "rounded-[var(--radius-panel)] border-2 border-brand bg-surface p-7"
                    : "rounded-[var(--radius-panel)] border border-line bg-surface p-7"
                }
                key={plan.plan}
              >
                <h2 className="text-lg font-bold text-ink">{planLabel(plan.plan)}</h2>

                <p className="mt-1 text-sm text-muted">
                  {subscriptionPlanTaglineKey(plan.plan)
                    ? t(subscriptionPlanTaglineKey(plan.plan)!)
                    : null}
                </p>

                <p className="mt-5 text-3xl font-extrabold tracking-[-0.03em] text-ink">
                  {plan.monthlyPriceVnd === 0
                    ? t("subscription.price.free")
                    : formatPrice(plan.monthlyPriceVnd)}
                </p>

                <p className="mt-1 text-sm text-muted">
                  {plan.monthlyPriceVnd === 0
                    ? null
                    : t("subscription.price.monthly", {
                        price: formatPrice(plan.monthlyPriceVnd),
                      })}
                </p>

                <button
                  className={
                    isCurrent
                      ? "mt-6 w-full rounded-full border border-line px-6 py-3 text-sm font-semibold text-muted"
                      : "mt-6 w-full rounded-full bg-brand-surface px-6 py-3 text-sm font-semibold text-white"
                  }
                  disabled={isCurrent || busyPlan !== null}
                  onClick={() => choosePlan(plan.plan)}
                  type="button"
                >
                  {isCurrent
                    ? t("subscription.action.current")
                    : t("subscription.action.choose")}
                </button>
              </article>
            );
          })}
        </section>

        {metered.length > 0 ? (
          <section
            className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
            data-testid="subscription-usage"
          >
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t("subscription.usage.title")}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {t("subscription.usage.subtitle")}
            </p>

            <ul className="mt-6 flex flex-col gap-3">
              {metered.map((usage) => {
                const key = subscriptionFeatureKey(usage.feature);
                const label = key ? t(key) : usage.feature;
                const limit = usage.limit ?? 0;
                const ratio = limit === 0 ? 0 : Math.min(1, usage.used / limit);

                return (
                  <li key={usage.feature}>
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-sm font-semibold text-ink">
                        {label}
                      </span>
                      <span className="text-sm text-muted">
                        {t("subscription.usage.used")} {usage.used} / {limit}
                      </span>
                    </div>

                    <div
                      aria-hidden="true"
                      className="mt-2 h-2 w-full overflow-hidden rounded-full bg-mist"
                    >
                      <div
                        className="h-full rounded-full bg-brand-surface"
                        style={{ width: `${Math.round(ratio * 100)}%` }}
                      />
                    </div>

                    <p className="mt-1 text-xs text-muted">
                      {t("subscription.usage.resetsAt", {
                        date: usage.resetsAt.slice(0, 10),
                      })}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {subscription?.subscription ? (
          <section
            className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
            data-testid="subscription-management"
          >
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t("subscription.currentPlan")}
            </h2>

            <p className="mt-2 text-[1.0625rem] font-semibold text-ink">
              {planLabel(subscription.effectivePlan)}
            </p>

            <button
              className="mt-6 rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink"
              onClick={() => toggleCancellation()}
              type="button"
            >
              {subscription.subscription.cancelAtPeriodEnd
                ? t("subscription.action.resume")
                : t("subscription.action.cancel")}
            </button>
          </section>
        ) : null}
      </div>
    </div>
  );
}
