import { StyleSheet, Switch, View } from "react-native";

import { NOTIFICATION_CATEGORIES } from "@aivo/settings-content";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useTheme } from "@/hooks/use-theme";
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
  const colors = useTheme();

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
      <Panel title={t("settings.notifications.title")}>
        {NOTIFICATION_CATEGORIES.map((category, index) => (
          <View
            key={category.id}
            style={[
              styles.row,
              index === 0 ? null : styles.rowBorder,
              index === 0 ? null : { borderBottomColor: colors.line },
            ]}
          >
            <View style={styles.rowText}>
              <AivoText style={[styles.label, { color: colors.text }]}>
                {t(category.labelKey)}
              </AivoText>

              <AivoText style={[styles.hint, { color: colors.textSecondary }]}>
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
                trackColor={{ false: colors.line, true: colors.brand }}
                value={preferences.enabled}
              />
            ) : (
              <AivoText
                style={[
                  styles.badge,
                  { borderColor: colors.line, color: colors.textSecondary },
                ]}
              >
                {t("settings.notifications.unavailable")}
              </AivoText>
            )}
          </View>
        ))}
      </Panel>
    </ProfileScreenShell>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: FeatureSpacing.md,
    paddingVertical: FeatureSpacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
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
