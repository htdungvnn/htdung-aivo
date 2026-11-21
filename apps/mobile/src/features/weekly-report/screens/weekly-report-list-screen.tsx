import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { WeeklyReport, WeeklyReportListItem } from "@aivo/types";
import { copyText, shortDateLabel } from "@aivo/i18n";
import { paletteFor } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { ScreenHeader } from "@/components/screen-header";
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
  onOpen: (report: WeeklyReportListItem | WeeklyReport) => void;
}) {
  const insets = useSafeAreaInsets();
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const { reports, latest, isLoading, hasError, reload } = useWeeklyReports();

  if (isLoading && reports.length === 0) {
    return (
      <View
        style={[styles.screen, styles.centered, { backgroundColor: colors.canvas }]}
        testID="weekly-report-list"
      >
        <ActivityIndicator color={colors.accent} />
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("weeklyReport.loading")}
        </AivoText>
      </View>
    );
  }

  if (hasError && reports.length === 0) {
    return (
      <View
        style={[styles.screen, styles.centered, { backgroundColor: colors.canvas }]}
        testID="weekly-report-list"
      >
        <ErrorState
          onRetry={reload}
          retryLabel={t("common.tryAgain")}
          testID="weekly-report-error"
          title={t("weeklyReport.loadFailed")}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.canvas, paddingTop: insets.top + 24 },
      ]}
      testID="weekly-report-list"
    >
      <ScreenHeader
        eyebrow={t("analysis.title")}
        title={t("weeklyReport.history.title")}
      />

      <FlatList
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        // The latest report is the card above the list, so the list leaves
        // it out: the week that just ended used to be listed twice.
        data={latest ? reports.filter((report) => report.id !== latest.id) : reports}
        keyExtractor={(report) => report.id}
        ListEmptyComponent={
          // The latest report is the card above the list, so an empty list
          // under it is not "no report": the sentence only shows when there
          // is no report at all.
          latest ? undefined : (
            <AivoText style={[styles.muted, { color: colors.muted }]}>
              {t("weeklyReport.empty")}
            </AivoText>
          )
        }
        ListHeaderComponent={
          /*
            The report of the week that just ended comes first: the server
            generates it when it does not exist yet, so the screen always
            opens on something.
          */
          latest ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => onOpen(latest)}
              style={[
                styles.latestCard,
                { backgroundColor: colors.mist, borderColor: colors.brand },
              ]}
              testID="weekly-report-latest"
            >
              <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
                {t("weeklyReport.week", {
                  from: shortDateLabel(locale, latest.periodStart),
                  to: shortDateLabel(locale, latest.periodEnd),
                })}
              </AivoText>

              <AivoText style={[styles.headline, { color: colors.ink }]}>
                {copyText(locale, latest.content.headline)}
              </AivoText>
            </Pressable>
          ) : undefined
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
            <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
              {t("weeklyReport.week", {
                from: shortDateLabel(locale, item.periodStart),
                to: shortDateLabel(locale, item.periodEnd),
              })}
            </AivoText>

            <AivoText style={[styles.headline, { color: colors.ink }]}>
              {copyText(locale, item.headline)}
            </AivoText>

            <AivoText style={[styles.muted, { color: colors.muted }]}>
              {item.score === null
                ? t("weeklyReport.missing")
                : `${item.score}/100`}
            </AivoText>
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
  latestCard: {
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
