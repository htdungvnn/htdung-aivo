import { useRouter } from "expo-router";
import type { PaywallReason } from "@aivo/billing-content";

import { Paywall } from "@/components/paywall";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The paywall of a metered feature.
 *
 * The API answers `BILLING_FEATURE_LOCKED` when the plan does not carry the
 * feature and `BILLING_QUOTA_EXCEEDED` when the quota of the period is used
 * up. Every metered screen shows the same prompt with the same next step,
 * so the copy and the route live here once.
 */
export function FeaturePaywall({
  reason,
  testID,
}: {
  reason: PaywallReason | null;
  testID?: string;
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
      // The plans live in the settings tab; `navigate` switches to it and
      // keeps the screen of the feature where the user left it.
      onAction={() => router.navigate("/profile/subscription")}
      testID={testID}
      title={t("subscription.paywall.title")}
    />
  );
}
