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
import { PricingFaq } from "./pricing-faq";
import { Reveal } from "./reveal";
import { Container } from "./section";
import { GlassCard } from "./landing-primitives";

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
    <section
      className="scroll-mt-24 border-b border-forest-800 bg-forest-900 py-20"
      id="pricing"
    >
      <Container>
        <div className="mb-10 text-center">
          <span className="mb-1 block text-xs font-bold tracking-wider text-mint-400 uppercase">
            {t("landing.pricingEyebrow")}
          </span>
          <h2 className="mx-auto max-w-2xl text-3xl font-black tracking-tight text-white sm:text-4xl">
            {t("landing.pricingHeading")}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
            {t("landing.pricingLead")}
          </p>

          <div
            aria-label={t("landing.pricingIntervalLabel")}
            className="mt-6 inline-flex items-center gap-1 rounded-full border border-forest-700 bg-forest-800 p-1 text-xs font-medium"
            role="group"
          >
            {(["MONTHLY", "ANNUAL"] as const).map((candidate) => (
              <button
                aria-pressed={candidate === billingInterval}
                className={`min-h-9 rounded-full px-4 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-400 ${
                  candidate === billingInterval
                    ? "bg-mint-500 font-bold text-forest-900 shadow"
                    : "text-slate-400 hover:text-white"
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
            <p className="text-[0.9375rem] text-slate-400" role="status">
              {t("landing.pricingLoading")}
            </p>
          ) : null}

          {loadState === "error" ? (
            <div
              className="flex flex-wrap items-center gap-4 rounded-[var(--radius-card)] border border-forest-700 bg-forest-850 p-6"
              role="alert"
            >
              <p className="text-[0.9375rem] text-white">
                {t("landing.pricingFailed")}
              </p>
              <button
                className="min-h-11 rounded-full border border-forest-600 px-5 text-[0.9375rem] font-semibold text-mint-400 hover:bg-forest-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-400"
                onClick={() => load()}
                type="button"
              >
                {t("common.tryAgain")}
              </button>
            </div>
          ) : null}

          {loadState === "ready" ? (
            <Reveal>
              <ul className="mx-auto grid max-w-6xl items-stretch gap-8 md:grid-cols-3">
                {plans.map((plan) => (
                  <PlanCard
                    interval={billingInterval}
                    key={plan.plan}
                    plan={plan}
                    trialDays={trialDays ?? 7}
                  />
                ))}
              </ul>

              <div className="mx-auto mt-8 max-w-3xl space-y-2 border-t border-forest-800/80 pt-6 text-center text-[0.9375rem] text-slate-400">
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

        <PricingFaq />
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
      className={`relative flex flex-col rounded-[var(--radius-panel)] p-7 ${
        recommended
          ? "aivo-glow z-10 border-2 border-mint-500 bg-forest-850/90 shadow-2xl md:scale-105"
          : "border border-forest-700 bg-forest-850/70"
      }`}
      data-testid={`pricing-plan-${plan.plan}`}
    >
      {recommended ? (
        <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-mint-500 px-3 py-0.5 text-[0.6875rem] font-extrabold tracking-wide text-forest-900 uppercase shadow">
          {t("landing.pricingRecommended")}
        </span>
      ) : null}

      <div>
        <h3 className="text-base font-bold text-white">
          {planLabel(plan.plan)}
        </h3>

        {tagline ? (
          <p className="mt-1 text-[0.9375rem] text-slate-400">{t(tagline)}</p>
        ) : null}
      </div>

      <p className="mt-4 mb-4 flex items-baseline gap-1.5">
        <span className="text-3xl leading-none font-black tracking-[-0.03em] text-white tabular-nums">
          {price === 0 ? t("subscription.price.free") : formatPrice(price)}
        </span>
        {price === 0 ? null : (
          <span className="text-xs font-medium text-slate-400">
            {t(
              interval === "MONTHLY"
                ? "landing.pricingPerMonth"
                : "landing.pricingPerYear",
            )}
          </span>
        )}
      </p>

      {price === 0 ? null : isAnnual ? (
        <p className="mb-4 text-[0.875rem] text-slate-400">
          {t("subscription.price.perMonth", {
            price: formatPrice(Math.round(plan.annualPriceVnd / 12)),
          })}
          {saving > 0 ? (
            <span className="ml-2 font-semibold text-mint-400">
              {t("subscription.price.annualSaving", {
                saving: formatPrice(saving),
              })}
            </span>
          ) : null}
        </p>
      ) : null}

      <ul className="flex-1 space-y-3 border-b border-forest-700 pb-6 text-xs">
        {pricingRows(plan.entitlements).map((row) => {
          const copy = entitlementLimitCopy(row);

          return (
            <li
              className="flex items-baseline justify-between gap-4"
              key={row.feature}
            >
              <span className={row.enabled ? "text-white" : "text-slate-400"}>
                {row.labelKey ? t(row.labelKey) : row.feature}
              </span>
              <span
                className={`text-right tabular-nums ${
                  row.enabled ? "font-semibold text-white" : "text-slate-400"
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
        className={`mt-6 flex min-h-12 items-center justify-center rounded-full px-6 text-[0.9375rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-400 ${
          recommended
            ? "bg-mint-500 font-bold text-forest-900 shadow-lg shadow-mint-500/30 hover:bg-mint-400"
            : "border border-forest-600 bg-forest-800 text-white hover:bg-forest-700"
        }`}
      />
    </li>
  );
}
