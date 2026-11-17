import { StyleSheet } from "react-native";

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
  const { t } = useLocale();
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

  return (
    <Panel testID="streak-card">
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
        {t("missions.streak.title")}
      </AivoText>

      <AivoText style={[styles.streak, { color: colors.ink }]}>
        {streak.streak.currentStreak > 0
          ? t("missions.streak", { days: streak.streak.currentStreak })
          : t("missions.streak.none")}
      </AivoText>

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
  eyebrow: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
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
});
