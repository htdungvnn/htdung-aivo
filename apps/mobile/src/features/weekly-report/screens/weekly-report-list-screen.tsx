import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { WeeklyReportListItem } from "@aivo/types";
import { paletteFor } from "@aivo/theme";

import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useWeeklyReports } from "../hooks/use-weekly-reports";

/**
 * The history of the weekly reports.
 *
 * The server generates the report of the last completed week when it does
 * not exist yet, so the history always shows the week that just ended. The
 * generation is idempotent: opening the screen twice never creates two
 * reports.
 */
export function WeeklyReportListScreen({
  onOpen,
}: {
  onOpen: (report: WeeklyReportListItem) => void;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const { reports, isLoading, hasError, reload } = useWeeklyReports();

  if (isLoading && reports.length === 0) {
    return (
      <View
        style={[styles.screen, styles.centered, { backgroundColor: colors.canvas }]}
        testID="weekly-report-list"
      >
        <ActivityIndicator color={colors.accent} />
        <Text style={[styles.muted, { color: colors.muted }]}>
          {t("weeklyReport.loading")}
        </Text>
      </View>
    );
  }

  if (hasError && reports.length === 0) {
    return (
      <View
        style={[styles.screen, styles.centered, { backgroundColor: colors.canvas }]}
        testID="weekly-report-list"
      >
        <Text style={[styles.title, { color: colors.ink }]}>
          {t("weeklyReport.loadFailed")}
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={reload}
          style={[styles.retry, { borderColor: colors.line }]}
          testID="weekly-report-retry"
        >
          <Text style={[styles.retryText, { color: colors.ink }]}>
            {t("common.tryAgain")}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View
      style={[styles.screen, { backgroundColor: colors.canvas }]}
      testID="weekly-report-list"
    >
      <Text style={[styles.eyebrow, { color: colors.brand }]}>
        {t("weeklyReport.history.title")}
      </Text>

      <FlatList
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        data={reports}
        keyExtractor={(report) => report.id}
        ListEmptyComponent={
          <Text style={[styles.muted, { color: colors.muted }]}>
            {t("weeklyReport.empty")}
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => onOpen(item)}
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.line },
            ]}
            testID={`weekly-report-item-${item.id}`}
          >
            <Text style={[styles.eyebrow, { color: colors.brand }]}>
              {t("weeklyReport.week", {
                from: item.periodStart,
                to: item.periodEnd,
              })}
            </Text>

            <Text style={[styles.headline, { color: colors.ink }]}>
              {item.headline}
            </Text>

            <Text style={[styles.muted, { color: colors.muted }]}>
              {item.score === null
                ? t("weeklyReport.missing")
                : `${item.score}/100`}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    gap: 16,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
  },
  headline: {
    fontSize: 18,
    fontWeight: "700",
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    marginTop: 12,
    gap: 6,
  },
  retry: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
  },
  retryText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
