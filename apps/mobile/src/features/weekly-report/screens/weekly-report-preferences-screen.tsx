import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { WeeklyReportDetailLevel } from "@aivo/types";
import { weeklyDeliveryDayKey, weeklyDetailLevelKey } from "@aivo/i18n";
import { paletteFor } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { ScreenHeader } from "@/components/screen-header";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useWeeklyReportPreferences } from "../hooks/use-weekly-report-preferences";

/**
 * The levels of detail the email of the report can carry.
 */
const DETAIL_LEVELS: readonly WeeklyReportDetailLevel[] = [
  "FULL",
  "SUMMARY",
  "MINIMAL",
];

/**
 * The preferences of the weekly report.
 *
 * The screen tells the server when the report arrives and how much of it the
 * email carries. The server owns the report and the delivery, so the screen
 * only declares the preference.
 */
export function WeeklyReportPreferencesScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const styles = useStyles(colors);

  const { loadState, preferences, saveState, refresh, save } =
    useWeeklyReportPreferences();

  if (loadState === "loading") {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <AivoText style={{ color: colors.muted }}>{t("weeklyReport.loading")}</AivoText>
      </View>
    );
  }

  if (loadState === "error" || !preferences) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <ErrorState
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          testID="weekly-report-preferences-error"
          title={t("weeklyReport.loadFailed")}
        />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + FeatureSpacing.xl,
          paddingBottom: insets.bottom + FeatureSpacing.xxl,
        },
      ]}
      style={styles.screen}
      testID="weekly-report-preferences"
    >
      <ScreenHeader
        eyebrow={t("navigation.progress")}
        title={t("weeklyReport.preferences.title")}
      />

      <Panel title={t("weeklyReport.preferences.title")}>
        <ToggleRow
          label={t("weeklyReport.preferences.enabled")}
          onChange={(enabled) => void save({ enabled })}
          testID="weekly-report-enabled"
          value={preferences.enabled}
        />

        <ToggleRow
          label={t("weeklyReport.preferences.emailEnabled")}
          onChange={(emailEnabled) => void save({ emailEnabled })}
          testID="weekly-report-email-enabled"
          value={preferences.emailEnabled}
        />

        <View style={styles.field}>
          <AivoText style={[styles.label, { color: colors.ink }]}>
            {t("weeklyReport.preferences.deliveryDay")}
          </AivoText>

          <View style={styles.chipRow}>
            {[0, 1, 2, 3, 4, 5, 6].map((day) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: preferences.deliveryDay === day }}
                key={day}
                onPress={() => void save({ deliveryDay: day })}
                style={[
                  styles.chip,
                  {
                    borderColor: colors.line,
                    backgroundColor:
                      preferences.deliveryDay === day ? colors.mist : "transparent",
                  },
                ]}
                testID={`weekly-report-delivery-day-${day}`}
              >
                <AivoText style={[styles.chipText, { color: colors.ink }]}>
                  {t(weeklyDeliveryDayKey(day))}
                </AivoText>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.field}>
          <AivoText style={[styles.label, { color: colors.ink }]}>
            {t("weeklyReport.preferences.deliveryTime")}
          </AivoText>

          <View style={styles.chipRow}>
            {[6, 7, 8, 12, 18, 20].map((hour) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: preferences.deliveryHour === hour }}
                key={hour}
                onPress={() => void save({ deliveryHour: hour })}
                style={[
                  styles.chip,
                  {
                    borderColor: colors.line,
                    backgroundColor:
                      preferences.deliveryHour === hour ? colors.mist : "transparent",
                  },
                ]}
                testID={`weekly-report-delivery-hour-${hour}`}
              >
                <AivoText style={[styles.chipText, { color: colors.ink }]}>
                  {String(hour).padStart(2, "0")}:00
                </AivoText>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.field}>
          <AivoText style={[styles.label, { color: colors.ink }]}>
            {t("weeklyReport.preferences.detailLevel")}
          </AivoText>

          <View style={styles.chipRow}>
            {DETAIL_LEVELS.map((level) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: preferences.detailLevel === level }}
                key={level}
                onPress={() => void save({ detailLevel: level })}
                style={[
                  styles.chip,
                  {
                    borderColor: colors.line,
                    backgroundColor:
                      preferences.detailLevel === level ? colors.mist : "transparent",
                  },
                ]}
                testID={`weekly-report-detail-level-${level}`}
              >
                <AivoText style={[styles.chipText, { color: colors.ink }]}>
                  {t(weeklyDetailLevelKey(level))}
                </AivoText>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.field}>
          <AivoText style={[styles.label, { color: colors.ink }]}>
            {t("weeklyReport.preferences.timezone")}
          </AivoText>

          <AivoText style={{ color: colors.muted }} testID="weekly-report-timezone">
            {preferences.timezone}
          </AivoText>
        </View>

        {saveState === "saved" ? (
          <AivoText
            style={{ color: colors.brand }}
            testID="weekly-report-preferences-saved"
          >
            {t("weeklyReport.preferences.saved")}
          </AivoText>
        ) : null}

        {saveState === "error" ? (
          <AivoText
            style={{ color: colors.danger }}
            testID="weekly-report-preferences-save-failed"
          >
            {t("weeklyReport.preferences.saveFailed")}
          </AivoText>
        ) : null}
      </Panel>
    </ScrollView>
  );
}

/**
 * One switch of the preferences.
 *
 * The switch carries its own state, so a visitor who cannot distinguish the
 * colors still reads whether the preference is on.
 */
function ToggleRow({
  label,
  value,
  onChange,
  testID,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  testID: string;
}) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const styles = useStyles(colors);

  return (
    <View style={styles.toggleRow}>
      <AivoText style={[styles.body, { color: colors.ink }]}>{label}</AivoText>

      <Button
        label={value ? "✓" : "—"}
        onPress={() => onChange(!value)}
        size="sm"
        variant={value ? "primary" : "secondary"}
        testID={testID}
      />
    </View>
  );
}

/**
 * The styles of the preferences of the report.
 */
function useStyles(colors: ReturnType<typeof paletteFor>) {
  return useMemo(
    () =>
      StyleSheet.create({
        screen: {
          flex: 1,
          backgroundColor: colors.canvas,
        },
        centered: {
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: FeatureSpacing.xl,
        },
        content: {
          paddingHorizontal: FeatureSpacing.lg,
          gap: FeatureSpacing.md,
        },
        body: {
          ...Typography.body,
          fontWeight: "500",
        },
        label: {
          ...Typography.small,
          fontWeight: "700",
        },
        field: {
          gap: FeatureSpacing.sm,
        },
        toggleRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: FeatureSpacing.md,
        },
        chipRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: FeatureSpacing.sm,
        },
        chip: {
          minHeight: 44,
          borderWidth: 1,
          borderRadius: FeatureRadius.pill,
          paddingHorizontal: FeatureSpacing.md,
          justifyContent: "center",
        },
        chipText: {
          ...Typography.small,
          fontWeight: "600",
        },
      }),
    [colors],
  );
}
