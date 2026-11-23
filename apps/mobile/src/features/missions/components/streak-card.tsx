import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatNumber } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { useMissions } from "../hooks/use-missions";
import { ForestRadius, ForestSpacing } from "@/constants/forest-scale";
import { useForestColors } from "@/hooks/use-forest-colors";

/**
 * The streak card.
 *
 * The card answers one question: how many days in a row did the user keep
 * the promise. The card lives on the Plan destination, because the plan of
 * the day is decided by how the streak stands.
 *
 * The card is quiet: a count and a small unit, never a sentence in
 * capitals.
 *
 * The card never awards the streak and never decides whether a day counts:
 * the server owns both.
 */
export function StreakCard() {
  const { locale, t } = useLocale();
  const colors = useForestColors();
  const { missions, isLoading, hasError, reload } = useMissions();

  if (isLoading && !missions) {
    return (
      <View
        style={[styles.card, { backgroundColor: colors.surface }]}
        testID="streak-card"
      >
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("missions.loading")}
        </AivoText>
      </View>
    );
  }

  if (hasError && !missions) {
    return (
      <View
        style={[styles.card, { backgroundColor: colors.surface }]}
        testID="streak-card"
      >
        <ErrorState
          onRetry={reload}
          retryLabel={t("common.tryAgain")}
          testID="streak-card-error"
          title={t("missions.loadFailed")}
        />
      </View>
    );
  }

  if (!missions) {
    return null;
  }

  const { streak } = missions;
  const days = streak.streak.currentStreak;

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }]}
      testID="streak-card"
    >
      <View style={styles.body}>
        <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
          {t("missions.streak.title")}
        </AivoText>

        {/*
          The count alone, with a small unit: a day without a streak reads 0,
          which is the honest answer, and the card stays as quiet as the
          other panels of the page.
        */}
        <View
          accessible
          accessibilityLabel={`${t("missions.streak.title")}: ${formatNumber(locale, days)} ${t("missions.streak.unit")}`}
          style={styles.countRow}
        >
          <AivoText
            style={[styles.count, { color: colors.ink }]}
            testID="streak-card-count"
          >
            {formatNumber(locale, days)}
          </AivoText>
          <AivoText style={[styles.unit, { color: colors.muted }]}>
            {t("missions.streak.unit")}
          </AivoText>
        </View>

        {streak.streak.streakFreezeCount > 0 ? (
          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {t("missions.freeze.available", {
              count: streak.streak.streakFreezeCount,
            })}
          </AivoText>
        ) : null}
      </View>

      <View
        style={[
          styles.icon,
          { backgroundColor: colors.surfaceLow, borderColor: colors.line },
        ]}
      >
        <Ionicons color={colors.brand} name="time" size={20} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: ForestSpacing.md,
    borderRadius: ForestRadius.card,
    padding: ForestSpacing.lg,
  },
  body: {
    flex: 1,
    gap: ForestSpacing.xs,
  },
  eyebrow: {
    ...Typography.eyebrow,
  },
  countRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  count: {
    ...Typography.heading,
    fontVariant: ["tabular-nums"],
  },
  unit: {
    ...Typography.small,
  },
  muted: {
    ...Typography.small,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
