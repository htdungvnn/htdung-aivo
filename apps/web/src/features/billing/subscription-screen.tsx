"use client";

import { useCallback, useEffect, useState } from "react";

import Link from "next/link";

import type {
  EntitlementsResponse,
  FeatureUsage,
  PlanPricing,
  SubscriptionBillingInterval,
  SubscriptionPlan,
  SubscriptionResponse,
  TrialState,
} from "@aivo/types";
import {
  entitlementLimitCopy,
  entitlementRows,
  formatPrice,
  planLabel,
  subscriptionSummary,
  trialPresentation,
  usageRows,
} from "@aivo/billing-content";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";
import { ApiError } from "@/src/lib/api";

import { ErrorState } from "@aivo/ui";

import {
  cancelSubscription,
  getBillingPlans,
  getEntitlements,
  getSubscription,
  getTrial,
  getUsage,
  goToCheckout,
  resumeSubscription,
  startCheckout,
} from "./api";
import { BetaNoticeDialog } from "./beta-notice-dialog";
import { ReferralPanel } from "./referral-panel";

/**
 * The subscription screen of AIVO.
 *
 * The screen shows what the server decided: the plan the user has right now,
 * the entitlements of that plan, the state of the trial and the usage of the
 * period. The prices come from the catalogue of the API, so a price is never
 * written twice.
 *
 * Choosing a plan starts a prepaid checkout on SePay. The plan is granted by
 * the server when SePay confirms the payment; this screen only reads the
 * result. While the gateway is not configured the API answers
 * `BILLING_PROVIDER_UNAVAILABLE` and the screen opens the beta notice, so it
 * never pretends to charge a card.
 */
type LoadState = "loading" | "ready" | "error";

/** The result SePay sends the customer back with. */
const PAYMENT_RESULT_KEYS = {
  success: "subscription.payment.success",
  error: "subscription.payment.error",
  cancel: "subscription.payment.cancel",
} as const;

/** How long the gateway usually needs to confirm a payment to the API. */
const CONFIRMATION_DELAY_MS = 4000;

/**
 * Read the result of a payment from the address and remove it, so a reload
 * of the page never shows the result twice.
 */
function consumePaymentResult(): keyof typeof PAYMENT_RESULT_KEYS | null {
  if (typeof window === "undefined") {
    return null;
  }

  const url = new URL(window.location.href);
  const result = url.searchParams.get("payment");

  if (result !== "success" && result !== "error" && result !== "cancel") {
    return null;
  }

  url.searchParams.delete("payment");
  url.searchParams.delete("invoice");
  window.history.replaceState(window.history.state, "", url.toString());

  return result;
}

export function SubscriptionScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [plans, setPlans] = useState<PlanPricing[]>([]);
  // False only when the API says no provider is configured; an older API
  // that omits the field keeps the old behavior of trying the checkout.
  const [checkoutAvailable, setCheckoutAvailable] = useState(true);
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
  // AIVO is a beta and takes no payment: every payment action opens the
  // notice instead of calling the payment endpoints, which answer 501.
  const [betaTrigger, setBetaTrigger] = useState<HTMLElement | null>(null);
  const [isBetaOpen, setIsBetaOpen] = useState(false);
  const openBetaNotice = useCallback((trigger: HTMLElement) => {
    setBetaTrigger(trigger);
    setIsBetaOpen(true);
  }, []);
  const closeBetaNotice = useCallback(() => setIsBetaOpen(false), []);
  // The yearly period is shown first: it is ten months for the price of
  // twelve, the better offer for a user who decides to pay.
  const [billingInterval, setBillingInterval] =
    useState<SubscriptionBillingInterval>("ANNUAL");
  const [pendingPlan, setPendingPlan] = useState<SubscriptionPlan | null>(null);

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
        setCheckoutAvailable(planList.checkoutAvailable !== false);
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

  // The customer comes back from SePay with the result in the address. The
  // confirmation reaches the API on its own channel, so a successful payment
  // reads the subscription again a moment later.
  useEffect(() => {
    const result = consumePaymentResult();

    if (!result) {
      return;
    }

    setNoticeMessage(t(PAYMENT_RESULT_KEYS[result]));

    if (result !== "success") {
      return;
    }

    const timer = window.setTimeout(() => load(), CONFIRMATION_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [load, t]);

  const choosePlan = useCallback(
    async (plan: SubscriptionPlan, trigger: HTMLElement) => {
      if (pendingPlan) {
        // One checkout at a time: a second tap never opens a second order.
        return;
      }

      if (!checkoutAvailable) {
        // No gateway is configured: skip a call that can only answer 501.
        openBetaNotice(trigger);

        return;
      }

      setPendingPlan(plan);
      setNoticeMessage(null);

      try {
        const checkout = await startCheckout(plan, billingInterval);

        setNoticeMessage(t("subscription.payment.redirecting"));
        goToCheckout(checkout);
      } catch (caught) {
        setPendingPlan(null);

        if (
          caught instanceof ApiError &&
          caught.code === "BILLING_PROVIDER_UNAVAILABLE"
        ) {
          openBetaNotice(trigger);

          return;
        }

        setNoticeMessage(failureMessage(caught, "subscription.error.internal"));
      }
    },
    [
      checkoutAvailable,
      failureMessage,
      billingInterval,
      openBetaNotice,
      pendingPlan,
      t,
    ],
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
    } catch (caught) {
      setNoticeMessage(failureMessage(caught, "subscription.error.internal"));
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
  // A plan bought through SePay is a prepaid period: it has no renewal to
  // cancel and no card to manage.
  const isPrepaid =
    subscription?.subscription?.provider === "sepay" &&
    subscription.effectiveStatus === "ACTIVE";
  const rows = entitlementRows(entitlements?.entitlements ?? []);
  const metered = usageRows(usages);
  // The history is a number of days, not a daily quota, so the shared helper
  // chooses the words of every limit.
  const limitText = (row: (typeof rows)[number]): string => {
    const copy = entitlementLimitCopy(row);

    return t(copy.key, copy.values);
  };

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

        <div
          aria-label={t("subscription.billing.label")}
          className="inline-flex self-start rounded-full border border-line bg-surface p-1"
          data-testid="subscription-interval"
          role="group"
        >
          {(["MONTHLY", "ANNUAL"] as const).map((value) => (
            <button
              aria-pressed={billingInterval === value}
              className={
                billingInterval === value
                  ? "min-h-11 rounded-full bg-brand-surface px-5 text-sm font-semibold text-white"
                  : "min-h-11 rounded-full px-5 text-sm font-semibold text-muted"
              }
              key={value}
              onClick={() => setBillingInterval(value)}
              type="button"
            >
              {value === "MONTHLY"
                ? t("subscription.billing.monthly")
                : t("subscription.billing.annual")}
            </button>
          ))}
        </div>

        <section
          className="grid gap-4 sm:grid-cols-3"
          data-testid="subscription-plans"
        >
          {plans.map((plan) => {
            const isCurrent = plan.plan === currentPlan;
            const isFree = plan.monthlyPriceVnd === 0;
            const isAnnual = billingInterval === "ANNUAL";
            const price = isAnnual ? plan.annualPriceVnd : plan.monthlyPriceVnd;
            const saving = plan.monthlyPriceVnd * 12 - plan.annualPriceVnd;
            // A prepaid plan is renewed by buying the next period of it.
            const canRenew = isCurrent && isPrepaid && !isFree;
            const isDisabled =
              isFree || (isCurrent && !canRenew) || pendingPlan !== null;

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
                  {isFree ? t("subscription.price.free") : formatPrice(price)}
                </p>

                <p className="mt-1 text-sm text-muted">
                  {isFree
                    ? null
                    : isAnnual
                      ? t("subscription.price.perMonth", {
                          price: formatPrice(Math.round(plan.annualPriceVnd / 12)),
                        })
                      : t("subscription.price.monthly", {
                          price: formatPrice(plan.monthlyPriceVnd),
                        })}
                </p>

                {!isFree && isAnnual && saving > 0 ? (
                  <p className="mt-2 inline-flex rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                    {t("subscription.price.annualSaving", {
                      saving: formatPrice(saving),
                    })}
                  </p>
                ) : null}

                {isFree ? null : (
                  <button
                    aria-busy={pendingPlan === plan.plan}
                    className={
                      isCurrent && !canRenew
                        ? "mt-6 min-h-11 w-full rounded-full border border-line px-6 py-3 text-sm font-semibold text-muted"
                        : "mt-6 min-h-11 w-full rounded-full bg-brand-surface px-6 py-3 text-sm font-semibold text-white disabled:opacity-60"
                    }
                    disabled={isDisabled}
                    onClick={(event) =>
                      void choosePlan(plan.plan, event.currentTarget)
                    }
                    type="button"
                  >
                    {pendingPlan === plan.plan
                      ? t("subscription.payment.redirecting")
                      : canRenew
                        ? t("subscription.action.renew")
                        : isCurrent
                          ? t("subscription.action.current")
                          : t("subscription.action.choose")}
                  </button>
                )}

                {isFree && isCurrent ? (
                  <p className="mt-6 text-sm font-semibold text-muted">
                    {t("subscription.action.current")}
                  </p>
                ) : null}
              </article>
            );
          })}
        </section>

        <p className="-mt-4 text-sm text-muted">
          {t("subscription.payment.methods")}
        </p>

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
                    {limitText(row)}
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

            {isPrepaid ? (
              <p
                className="mt-4 text-sm text-muted"
                data-testid="subscription-prepaid"
              >
                {t("subscription.payment.prepaid", {
                  date: (subscription.subscription.currentPeriodEndsAt ?? "").slice(
                    0,
                    10,
                  ),
                })}
              </p>
            ) : (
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
                onClick={(event) => openBetaNotice(event.currentTarget)}
                type="button"
              >
                {t("subscription.action.manage")}
              </button>
            </div>
            )}
          </section>
        ) : null}

        <ReferralPanel />

        {/*
          The screen of the program.

          The panel above shows the code of the user. The screen carries the
          program of the invitation, so the panel offers the way to it.
        */}
        <Link
          className="flex items-center justify-between rounded-[var(--radius-panel)] border border-line bg-surface px-6 py-5 transition-colors hover:bg-mist"
          data-testid="subscription-referral-link"
          href="/profile/referral"
        >
          <span className="text-[1.0625rem] font-semibold text-ink">
            {t("referral.openProgram")}
          </span>
          <span aria-hidden="true" className="text-muted">
            &rarr;
          </span>
        </Link>

        <section
          className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
          data-testid="subscription-restore"
        >
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("subscription.action.restore")}
          </h2>

          <button
            className="mt-4 rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink"
            onClick={(event) => openBetaNotice(event.currentTarget)}
            type="button"
          >
            {t("subscription.action.restore")}
          </button>
        </section>
      </div>

      <BetaNoticeDialog
        onClose={closeBetaNotice}
        open={isBetaOpen}
        returnFocusTo={betaTrigger}
      />
    </div>
  );
}
