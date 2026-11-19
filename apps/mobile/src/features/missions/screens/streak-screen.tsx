import { useState } from "react";
import { ScrollView, Share, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { StreakDay } from "@aivo/types";
import { streakDayStateKey } from "@aivo/i18n";
import { shareLink } from "@aivo/navigation";
import { paletteFor } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { ScreenHeader } from "@/components/screen-header";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useStreak } from "../hooks/use-streak";

/**
 * The streak of the user.
 *
 * The screen answers one question: how long did the user keep the promise.
 * The calendar shows every day of the month and its state, and the summary
 * shows the streak, the freezes and the level.
 *
 * Every number comes from the server. The screen never awards the streak and
 * never decides whether a day counts.
 */
export function StreakScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  const { loadState, calendar, streak, refresh } = useStreak();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          backgroundColor: colors.canvas,
          paddingTop: insets.top + FeatureSpacing.lg,
          paddingBottom: insets.bottom + FeatureSpacing.xxl,
        },
      ]}
    >
      <ScreenHeader
        description={t("missions.streak.days", {
          days: streak?.streak.longestStreak ?? 0,
        })}
        eyebrow={t("navigation.home")}
        title={t("missions.streak.title")}
      />

      {loadState === "loading" ? (
        <AivoText style={{ color: colors.muted }}>{t("missions.loading")}</AivoText>
      ) : null}

      {loadState === "error" ? (
        <ErrorState
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          testID="streak-error"
          title={t("missions.loadFailed")}
        />
      ) : null}

      {loadState === "ready" && streak ? (
        <>
          <AivoText
            style={[styles.streak, { color: colors.ink }]}
            testID="streak-current"
          >
            {streak.streak.currentStreak > 0
              ? t("missions.streak", { days: streak.streak.currentStreak })
              : t("missions.streak.none")}
          </AivoText>

          {streak.streak.currentStreak > 0 ? (
            <ShareStreakButton days={streak.streak.currentStreak} />
          ) : null}

          {streak.streak.streakFreezeCount > 0 ? (
            <AivoText style={[styles.muted, { color: colors.muted }]}>
              {t("missions.freeze.available", {
                count: streak.streak.streakFreezeCount,
              })}
            </AivoText>
          ) : null}

          <Panel title={t("missions.calendar.title")}>
            {calendar && calendar.days.length > 0 ? (
              <View style={styles.calendar} testID="streak-calendar">
                {calendar.days.map((day) => (
                  <CalendarDay day={day} key={day.date} />
                ))}
              </View>
            ) : (
              <EmptyState
                description={t("missions.empty")}
                testID="streak-empty"
                title={t("missions.empty")}
              />
            )}
          </Panel>
        </>
      ) : null}
    </ScrollView>
  );
}

/**
 * Share the streak with a friend through the share sheet of the system.
 *
 * The message holds the length of the streak and a link to the public page
 * of AIVO, nothing else: no weight, no calorie and no other health value
 * leaves the app.
 */
function ShareStreakButton({ days }: { days: number }) {
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const [failed, setFailed] = useState(false);

  const share = async () => {
    setFailed(false);

    try {
      await Share.share({
        message: t("missions.shareMessage", { days, url: shareLink("streak") }),
      });
    } catch {
      setFailed(true);
    }
  };

  return (
    <View style={styles.share}>
      <Button
        label={t("missions.share")}
        onPress={() => void share()}
        size="sm"
        testID="streak-share"
      />
      {failed ? (
        <AivoText
          accessibilityLiveRegion="polite"
          style={[styles.muted, { color: colors.danger }]}
        >
          {t("missions.shareFailed")}
        </AivoText>
      ) : null}
    </View>
  );
}

/**
 * One day of the calendar.
 *
 * The day carries its state in a word and in a shape, never in the color
 * alone: a user who cannot see the colors still reads the calendar.
 */
function CalendarDay({ day }: { day: StreakDay }) {
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  const label = t(streakDayStateKey(day.state));

  const background =
    day.state === "COMPLETED"
      ? colors.accent
      : day.state === "PROTECTED"
        ? colors.brand
        : day.state === "MISSED"
          ? colors.danger
          : colors.mist;

  const foreground =
    day.state === "COMPLETED" || day.state === "PROTECTED"
      ? colors.accentInk
      : day.state === "MISSED"
        ? colors.canvas
        : colors.muted;

  return (
    <View
      accessibilityLabel={`${day.date} ${label}`}
      style={[styles.day, { backgroundColor: background }]}
      testID={`streak-day-${day.state}`}
    >
      <AivoText style={[styles.dayNumber, { color: foreground }]}>
        {Number(day.date.slice(-2))}
      </AivoText>

      {day.state === "COMPLETED" ? (
        <AivoText style={[styles.dayMark, { color: foreground }]}>✓</AivoText>
      ) : null}

      {day.state === "PROTECTED" ? (
        <AivoText style={[styles.dayMark, { color: foreground }]}>❄</AivoText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: FeatureSpacing.md,
    paddingHorizontal: FeatureSpacing.lg,
  },
  streak: {
    ...Typography.metric,
    fontSize: 34,
    // The streak copy is written in capitals, and a stacked mark on a
    // capital (Ắ, Ỗ) needs 1.5 times the size; 1.35 still clipped it.
    lineHeight: 52,
  },
  muted: {
    ...Typography.small,
  },
  share: {
    alignItems: "flex-start",
    gap: FeatureSpacing.xs,
  },
  calendar: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: FeatureSpacing.xs,
  },
  day: {
    width: "13%",
    aspectRatio: 1,
    borderRadius: FeatureRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
  },
  dayNumber: {
    ...Typography.caption,
    fontWeight: "700",
  },
  dayMark: {
    ...Typography.caption,
    fontSize: 10,
  },
});
