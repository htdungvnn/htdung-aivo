import { StyleSheet, View } from "react-native";
import { formatNumber } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useMissions } from "../hooks/use-missions";

/**
 * The streak card.
 *
 * The card answers one question: how many days in a row did the user keep
 * the promise. The card lives on the Plan destination, because the plan of
 * the day is decided by how the streak stands.
 *
 * The card never awards the streak and never decides whether a day counts:
 * the server owns both.
 */
export function StreakCard() {
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const { missions, isLoading, hasError, reload } = useMissions();

  if (isLoading && !missions) {
    return (
      <Panel testID="streak-card">
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("missions.loading")}
        </AivoText>
      </Panel>
    );
  }

  if (hasError && !missions) {
    return (
      <Panel testID="streak-card">
        <ErrorState
          onRetry={reload}
          retryLabel={t("common.tryAgain")}
          testID="streak-card-error"
          title={t("missions.loadFailed")}
        />
      </Panel>
    );
  }

  if (!missions) {
    return null;
  }

  const { streak } = missions;
  const days = streak.streak.currentStreak;

  return (
    // The title of the panel, like every other panel of the page.
    <Panel testID="streak-card" title={t("missions.streak.title")}>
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
    </Panel>
  );
}

const styles = StyleSheet.create({
  countRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  count: {
    ...Typography.metric,
    fontVariant: ["tabular-nums"],
  },
  unit: {
    ...Typography.small,
  },
  muted: {
    ...Typography.small,
  },
});
