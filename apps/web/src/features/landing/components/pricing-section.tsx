"use client";

import { useCallback, useEffect, useState } from "react";

import type { PlanPricing } from "@aivo/types";
import {
  entitlementLimitCopy,
  formatPrice,
  planLabel,
  planTaglineKey,
  pricingRows,
} from "@aivo/billing-content";

import { getBillingPlans } from "@/src/features/billing/api";
import { useLocale } from "@/src/features/settings/locale-provider";

import { PrimaryCta } from "./cta-link";
import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";

/** The plan the page recommends: the main plan of the catalogue. */
const RECOMMENDED_PLAN = "PLUS";

type LoadState = "loading" | "ready" | "error";
type Interval = "MONTHLY" | "ANNUAL";

/**
 * The pricing of the landing page.
 *
 * The plans, the prices, the trial and every limit come from the public
 * catalogue of the API (`GET /billing/plans`), so a price is never written in
 * the page and never drifts from what the app charges. While the catalogue
 * cannot be read, the section says so and offers to read it again: it never
 * shows a price of its own.
 *
 * AIVO takes no online payment yet, so every card leads to the sign-up, and
 * the section says that the trial is the way to try the paid features.
 */
export function PricingSection() {
  const { t } = useLocale();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [plans, setPlans] = useState<PlanPricing[]>([]);
  const [checkoutAvailable, setCheckoutAvailable] = useState(false);
  const [billingInterval, setBillingInterval] = useState<Interval>("ANNUAL");

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getBillingPlans()
      .then((response) => {
        if (active) {
          setPlans(response.plans);
          setCheckoutAvailable(response.checkoutAvailable === true);
          setLoadState("ready");
        }
      })
      .catch(() => {
        if (active) {
          setLoadState("error");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => load(), [load]);

  const trialDays = plans.find((plan) => plan.trialDays > 0)?.trialDays ?? null;

  return (
    <section className="py-16 lg:py-24" id="pricing">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeader
            eyebrow={t("landing.pricingEyebrow")}
            heading={t("landing.pricingHeading")}
            lead={t("landing.pricingLead")}
          />

          <div
            aria-label={t("landing.pricingIntervalLabel")}
            className="flex gap-1 rounded-full bg-mist p-1"
            role="group"
          >
            {(["MONTHLY", "ANNUAL"] as const).map((candidate) => (
              <button
                aria-pressed={candidate === billingInterval}
                className={`min-h-11 rounded-full px-5 text-[0.9375rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  candidate === billingInterval
                    ? "bg-brand-surface text-white"
                    : "text-muted hover:text-ink"
                }`}
                key={candidate}
                onClick={() => setBillingInterval(candidate)}
                type="button"
              >
                {t(
                  candidate === "MONTHLY"
                    ? "landing.pricingMonthly"
                    : "landing.pricingAnnual",
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-12" aria-busy={loadState === "loading"}>
          {loadState === "loading" ? (
            <p className="text-[0.9375rem] text-muted" role="status">
              {t("landing.pricingLoading")}
            </p>
          ) : null}

          {loadState === "error" ? (
            <div
              className="flex flex-wrap items-center gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-6"
              role="alert"
            >
              <p className="text-[0.9375rem] text-ink">
                {t("landing.pricingFailed")}
              </p>
              <button
                className="min-h-11 rounded-full border border-line px-5 text-[0.9375rem] font-semibold text-brand hover:bg-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                onClick={() => load()}
                type="button"
              >
                {t("common.tryAgain")}
              </button>
            </div>
          ) : null}

          {loadState === "ready" ? (
            <Reveal>
              <ul className="grid gap-5 lg:grid-cols-3">
                {plans.map((plan) => (
                  <PlanCard
                    interval={billingInterval}
                    key={plan.plan}
                    plan={plan}
                    trialDays={trialDays ?? 7}
                  />
                ))}
              </ul>

              <div className="mt-8 space-y-2 text-[0.9375rem] text-muted">
                {trialDays === null ? null : (
                  <p data-testid="pricing-trial">
                    {t("landing.pricingTrial", { days: trialDays })}
                  </p>
                )}
                {checkoutAvailable ? null : (
                  <p data-testid="pricing-beta-note">
                    {t("landing.pricingPaymentNote")}
                  </p>
                )}
              </div>
            </Reveal>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/**
 * One plan of the catalogue.
 */
function PlanCard({
  plan,
  interval,
  trialDays,
}: {
  plan: PlanPricing;
  interval: Interval;
  trialDays: number;
}) {
  const { t } = useLocale();
  const recommended = plan.plan === RECOMMENDED_PLAN;
  const price = interval === "MONTHLY" ? plan.monthlyPriceVnd : plan.annualPriceVnd;
  const tagline = planTaglineKey(plan.plan);
  const isAnnual = interval === "ANNUAL";
  const saving = plan.monthlyPriceVnd * 12 - plan.annualPriceVnd;
  const ctaKey =
    plan.plan === "PRO"
      ? "landing.pricingCtaPro"
      : plan.plan === "PLUS"
        ? "landing.pricingCtaPlus"
        : null;

  return (
    <li
      className={`relative flex flex-col rounded-[var(--radius-panel)] bg-surface p-7 ${
        recommended
          ? "border-2 border-brand shadow-[var(--shadow-lift)]"
          : "border border-line"
      }`}
      data-testid={`pricing-plan-${plan.plan}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold tracking-[-0.01em] text-ink">
          {planLabel(plan.plan)}
        </h3>
        {recommended ? (
          <span className="rounded-full bg-mist px-3 py-1 text-[0.8125rem] font-semibold text-brand">
            {t("landing.pricingRecommended")}
          </span>
        ) : null}
      </div>

      {tagline ? (
        <p className="mt-1 text-[0.9375rem] text-muted">{t(tagline)}</p>
      ) : null}

      <p className="mt-6 flex items-baseline gap-1.5">
        <span className="text-[2.25rem] leading-none font-extrabold tracking-[-0.035em] text-ink tabular-nums">
          {price === 0 ? t("subscription.price.free") : formatPrice(price)}
        </span>
        {price === 0 ? null : (
          <span className="text-[0.9375rem] text-muted">
            {t(
              interval === "MONTHLY"
                ? "landing.pricingPerMonth"
                : "landing.pricingPerYear",
            )}
          </span>
        )}
      </p>

      {price === 0 ? null : isAnnual ? (
        <p className="mt-1 text-[0.875rem] text-muted">
          {t("subscription.price.perMonth", {
            price: formatPrice(Math.round(plan.annualPriceVnd / 12)),
          })}
          {saving > 0 ? (
            <span className="ml-2 font-semibold text-brand">
              {t("subscription.price.annualSaving", {
                saving: formatPrice(saving),
              })}
            </span>
          ) : null}
        </p>
      ) : null}

      <ul className="mt-7 flex-1 space-y-3 border-t border-line pt-6">
        {pricingRows(plan.entitlements).map((row) => {
          const copy = entitlementLimitCopy(row);

          return (
            <li
              className="flex items-baseline justify-between gap-4 text-[0.9375rem]"
              key={row.feature}
            >
              <span className={row.enabled ? "text-ink" : "text-muted"}>
                {row.labelKey ? t(row.labelKey) : row.feature}
              </span>
              <span
                className={`text-right tabular-nums ${
                  row.enabled ? "font-semibold text-ink" : "text-muted"
                }`}
              >
                {t(copy.key, copy.values)}
              </span>
            </li>
          );
        })}
      </ul>

      <PrimaryCta
        label={ctaKey ? t(ctaKey, { days: trialDays }) : undefined}
        className={`mt-8 flex min-h-12 items-center justify-center rounded-full px-6 text-[0.9375rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
          recommended
            ? "bg-brand-surface text-white hover:bg-brand-hover"
            : "border border-line text-brand hover:bg-mist"
        }`}
      />
    </li>
  );
}
