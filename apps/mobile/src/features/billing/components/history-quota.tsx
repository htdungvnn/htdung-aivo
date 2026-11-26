import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import type { FeatureUsage } from "@aivo/types";
import { usageRows } from "@aivo/billing-content";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";

/**
 * The quota of the history of the photos.
 *
 * The design shows the uses of the period next to the plan. The number comes
 * from the usage the server sent, so the bar and the sentence can never
 * disagree with each other.
 */
export function HistoryQuota({
  usages,
  testID,
}: {
  usages: FeatureUsage[];
  testID?: string;
}) {
  const { t, locale } = useLocale();
  const colors = useSettingsColors();

  const metered = useMemo(() => {
    const rows = usageRows(usages);

    return rows.find((row) => row.feature === "NUTRITION_REPORT") ?? null;
  }, [usages]);

  if (!metered || metered.limit === null) {
    return null;
  }

  return (
    <View style={styles.quota} testID={testID}>
      <View style={styles.quotaHeader}>
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("subscription.plan.historyQuota")}
        </AivoText>

        <AivoText style={[styles.quotaValue, { color: colors.brand }]}>
          {t("subscription.plan.historyQuotaValue", {
            used: metered.used,
            limit: metered.limit,
          })}
        </AivoText>
      </View>

      <View style={[styles.track, { backgroundColor: colors.hairline }]}>
        <View
          style={[
            styles.fill,
            {
              backgroundColor: colors.brandSurface,
              width: `${Math.round((metered.ratio ?? 0) * 100)}%`,
            },
          ]}
        />
      </View>

      <AivoText style={[styles.hint, { color: colors.brand }]}>
        {t("subscription.plan.historyQuotaResets", {
          date: new Date(metered.resetsAt).toLocaleDateString(
            locale === "vi" ? "vi-VN" : "en-US",
          ),
        })}
      </AivoText>
    </View>
  );
}

/**
 * The badge of a plan that is over.
 */
export function ExpiredBadge() {
  const { t } = useLocale();
  const colors = useSettingsColors();

  return (
    <View style={[styles.expiredBadge, { borderColor: colors.badge }]}>
      <View style={[styles.expiredDot, { backgroundColor: colors.badgeInk }]} />
      <AivoText style={[styles.expiredText, { color: colors.badgeInk }]}>
        {t("subscription.plan.expiredBadge")}
      </AivoText>
    </View>
  );
}

/**
 * The icon of the plan, the way the design draws it.
 */
export function PlanIcon() {
  const colors = useSettingsColors();

  return (
    <View
      style={[
        styles.planIcon,
        { backgroundColor: colors.badge, borderColor: colors.hairline },
      ]}
    >
      <Ionicons color={colors.brand} name="shield-checkmark" size={18} />
    </View>
  );
}

const styles = StyleSheet.create({
  quota: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: FeatureSpacing.sm,
    gap: 4,
  },
  quotaHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: FeatureSpacing.sm,
  },
  quotaValue: {
    ...Typography.caption,
    fontWeight: "700",
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 3,
  },
  expiredBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    borderWidth: 1,
    borderRadius: FeatureRadius.pill,
    paddingHorizontal: FeatureSpacing.sm,
    paddingVertical: 3,
  },
  expiredDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  expiredText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  planIcon: {
    width: 40,
    height: 40,
    borderRadius: FeatureRadius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  muted: {
    ...Typography.small,
  },
  hint: {
    ...Typography.caption,
  },
});
