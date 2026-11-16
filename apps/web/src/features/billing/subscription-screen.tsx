"use client";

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
  formatPrice,
  paywallReason,
  planLabel,
  subscriptionSummary,
  trialPresentation,
  usageRows,
} from "@aivo/billing-content";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState } from "@aivo/ui";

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
} from "./api";

/**
 * The subscription screen of AIVO.
 *
 * The screen shows what the server decided: the plan the user has right now,
 * the entitlements of that plan, the state of the trial and the usage of the
 * period. The prices come from the catalogue of the API, so a price is never
 * written twice.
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
  const [entitlements, setEntitlements] = useState<EntitlementsResponse | null>(
    null,
  );
  const [usages, setUsages] = useState<FeatureUsage[]>([]);
  const [trialState, setTrialState] = useState<TrialState | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [busyPlan, setBusyPlan] = useState<SubscriptionPlan | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void Promise.all([
      getBillingPlans(),
      getSubscription(),
      getEntitlements(),
      getTrial(),
      getUsage(),
    ])
      .then(([planList, current, allowed, trial, usage]) => {
        if (!active) {
          return;
        }

        setPlans(planList.plans);
        setSubscription(current);
        setEntitlements(allowed);
        setUsages(usage.usages);
        setTrialState(trial);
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

        const reason = paywallReason(code);

        setNoticeMessage(
          reason === "quotaExceeded"
            ? t("subscription.paywall.quotaExceeded")
            : reason === "featureLocked"
              ? t("subscription.paywall.featureLocked")
              : code === "BILLING_PROVIDER_UNAVAILABLE"
                ? t("subscription.provider.unavailable")
                : t("subscription.error.internal"),
        );
      } finally {
        setBusyPlan(null);
      }
    },
    [failureMessage, t],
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
  }, [subscription, failureMessage, t]);

  const managePayment = useCallback(async () => {
    setNoticeMessage(null);
    setErrorMessage(null);

    try {
      const result = await openPortal();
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
    }
  }, [failureMessage, t]);

  const restore = useCallback(async () => {
    setNoticeMessage(null);
    setErrorMessage(null);

    try {
      const result = await restorePurchases();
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
    }
  }, [failureMessage, t]);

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
        <div className="max-w-md">
          <ErrorState
            headingLevel={1}
            title={t("subscription.loadFailed")}
            description={
              errorMessage && errorMessage !== t("subscription.loadFailed")
                ? errorMessage
                : undefined
            }
            onRetry={() => load()}
            retryLabel={t("subscription.retry")}
          />
        </div>
      </div>
    );
  }

  const summary = subscriptionSummary(subscription);
  // The dedicated endpoint owns the trial, so its answer is the one the
  // screen shows. The trial of the subscription is only the fallback for a
  // server that did not answer the dedicated endpoint.
  const trial = trialPresentation(trialState ?? subscription?.trial ?? null);
  const currentPlan = subscription?.effectivePlan ?? "FREE";
  const rows = entitlementRows(entitlements?.entitlements ?? []);
  const metered = usageRows(usages);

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

        {trial.state === "active" ? (
          <section
            className="rounded-[var(--radius-panel)] border border-brand/30 bg-brand/10 p-6"
            data-testid="subscription-trial"
          >
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t("subscription.trial.title")}
            </h2>
            <p className="mt-2 text-[1.0625rem] font-semibold text-ink">
              {t(trial.messageKey, {
                days: trial.daysRemaining ?? 0,
              })}
            </p>
          </section>
        ) : null}

        {trial.state === "available" ? (
          <section
            className="rounded-[var(--radius-panel)] border border-brand/30 bg-brand/10 p-6"
            data-testid="subscription-trial-available"
          >
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t("subscription.trial.title")}
            </h2>
            <p className="mt-2 text-[1.0625rem] font-semibold text-ink">
              {t(trial.messageKey, {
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
                  {summary?.taglineKey && summary.plan === plan.plan
                    ? t(summary.taglineKey)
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

        {rows.length > 0 ? (
          <section
            className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
            data-testid="subscription-entitlements"
          >
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t("subscription.entitlements.title")}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {t("subscription.entitlements.subtitle")}
            </p>

            <ul className="mt-6 flex flex-col gap-3">
              {rows.map((row) => (
                <li
                  className="flex items-baseline justify-between gap-4"
                  key={row.feature}
                >
                  <span className="text-sm font-semibold text-ink">
                    {row.labelKey ? t(row.labelKey) : row.feature}
                  </span>

                  <span className="text-sm text-muted">
                    {row.enabled
                      ? row.limit === null
                        ? t("subscription.entitlements.unlimited")
                        : t(
                            row.window === "MONTHLY"
                              ? "subscription.entitlements.perMonth"
                              : row.window === "WEEKLY"
                                ? "subscription.entitlements.perWeek"
                                : "subscription.entitlements.perDay",
                            { count: row.limit },
                          )
                      : t("subscription.entitlements.locked")}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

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
              {metered.map((usage) => (
                <li key={usage.feature}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-sm font-semibold text-ink">
                      {usage.labelKey ? t(usage.labelKey) : usage.feature}
                    </span>
                    <span className="text-sm text-muted">
                      {t("subscription.usage.used")} {usage.used} / {usage.limit}
                    </span>
                  </div>

                  <div
                    aria-hidden="true"
                    className="mt-2 h-2 w-full overflow-hidden rounded-full bg-mist"
                  >
                    <div
                      className="h-full rounded-full bg-brand-surface"
                      style={{
                        width: `${Math.round((usage.ratio ?? 0) * 100)}%`,
                      }}
                    />
                  </div>

                  <p className="mt-1 text-xs text-muted">
                    {t("subscription.usage.resetsAt", {
                      date: usage.resetsAt.slice(0, 10),
                    })}
                  </p>
                </li>
              ))}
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

            <p className="mt-1 text-sm text-muted">
              {summary ? t(summary.statusKey) : null}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink"
                onClick={() => toggleCancellation()}
                type="button"
              >
                {subscription.subscription.cancelAtPeriodEnd
                  ? t("subscription.action.resume")
                  : t("subscription.action.cancel")}
              </button>

              <button
                className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink"
                data-testid="subscription-manage"
                onClick={() => managePayment()}
                type="button"
              >
                {t("subscription.action.manage")}
              </button>
            </div>
          </section>
        ) : null}

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="subscription-restore"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("subscription.action.restore")}
          </h2>

          <button
            className="mt-4 rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink"
            onClick={() => restore()}
            type="button"
          >
            {t("subscription.action.restore")}
          </button>
        </section>
      </div>
    </div>
  );
}
