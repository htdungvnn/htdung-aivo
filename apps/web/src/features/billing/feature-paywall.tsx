"use client";

import { useRouter } from "next/navigation";
import type { PaywallReason } from "@aivo/billing-content";
import { Paywall } from "@aivo/ui";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The paywall of a metered feature.
 *
 * The API answers `BILLING_FEATURE_LOCKED` when the plan does not carry the
 * feature and `BILLING_QUOTA_EXCEEDED` when the quota of the period is used
 * up. Every metered screen shows the same prompt with the same next step, so
 * the copy and the route live here once. It is the Web counterpart of the
 * `FeaturePaywall` of the Mobile client.
 */
export function FeaturePaywall({
  reason,
  testId,
}: {
  reason: PaywallReason | null;
  testId?: string;
}) {
  const router = useRouter();
  const { t } = useLocale();

  if (reason === null) {
    return null;
  }

  return (
    <Paywall
      actionLabel={t("subscription.paywall.cta")}
      description={t(
        reason === "quotaExceeded"
          ? "subscription.paywall.quotaExceeded"
          : "subscription.paywall.featureLocked",
      )}
      onAction={() => router.push("/profile/subscription")}
      testId={testId}
      title={t("subscription.paywall.title")}
    />
  );
}
