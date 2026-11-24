import { StyleSheet, Switch, View } from "react-native";

import { NOTIFICATION_CATEGORIES } from "@aivo/settings-content";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { SettingsSectionLabel } from "@/features/settings/components/settings-section-label";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";
import { useWeeklyReportPreferences } from "@/features/weekly-report/hooks/use-weekly-report-preferences";

import { ProfileScreenShell } from "../profile-shell";

/**
 * The notifications of the user.
 *
 * AIVO has no push infrastructure yet, so the only notification it can
 * really deliver is the weekly report, which travels by email. The other
 * categories are listed so the user knows they exist, and they are marked
 * as unavailable instead of pretending to be a switch that does nothing.
 */
export function NotificationsScreen() {
  const { t } = useLocale();
  const colors = useSettingsColors();

  const { loadState, preferences, refresh, save } =
    useWeeklyReportPreferences();

  if (loadState === "loading") {
    return (
      <ProfileScreenShell
        description={t("settings.notifications.description")}
        title={t("settings.notifications.title")}
      >
        <AivoText style={{ color: colors.muted }}>
          {t("common.loading")}
        </AivoText>
      </ProfileScreenShell>
    );
  }

  if (loadState === "error") {
    return (
      <ProfileScreenShell
        description={t("settings.notifications.description")}
        title={t("settings.notifications.title")}
      >
        <ErrorState
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          title={t("settings.notifications.loadFailed")}
        />
      </ProfileScreenShell>
    );
  }

  return (
    <ProfileScreenShell
      description={t("settings.notifications.description")}
      title={t("settings.notifications.title")}
    >
      <View style={styles.section}>
        <SettingsSectionLabel>
          {t("settings.notifications.title")}
        </SettingsSectionLabel>

        <SettingsCard>
          {NOTIFICATION_CATEGORIES.map((category, index) => (
            <View
              key={category.id}
              style={[
                styles.row,
                index === 0 ? null : styles.rowBorder,
                index === 0 ? null : { borderBottomColor: colors.hairline },
              ]}
            >
              <View style={styles.rowText}>
                <AivoText style={[styles.label, { color: colors.ink }]}>
                  {t(category.labelKey)}
                </AivoText>

                <AivoText style={[styles.hint, { color: colors.muted }]}>
                  {category.available
                    ? t(category.descriptionKey)
                    : t("settings.notifications.unavailableDescription")}
                </AivoText>
              </View>

              {category.id === "weeklyReport" && preferences ? (
                <Switch
                  accessibilityLabel={t(category.labelKey)}
                  onValueChange={(enabled) => {
                    void save({ enabled });
                  }}
                  trackColor={{ false: colors.hairline, true: colors.brand }}
                  value={preferences.enabled}
                />
              ) : (
                <AivoText
                  style={[
                    styles.badge,
                    {
                      backgroundColor: colors.badge,
                      borderColor: colors.hairline,
                      color: colors.badgeInk,
                    },
                  ]}
                >
                  {t("settings.notifications.unavailable")}
                </AivoText>
              )}
            </View>
          ))}
        </SettingsCard>
      </View>
    </ProfileScreenShell>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: FeatureSpacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: FeatureSpacing.md,
    paddingVertical: FeatureSpacing.md,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: {
    flex: 1,
    gap: FeatureSpacing.xs,
  },
  label: {
    ...Typography.body,
    fontWeight: "600",
  },
  hint: {
    ...Typography.caption,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: FeatureSpacing.md,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
});
