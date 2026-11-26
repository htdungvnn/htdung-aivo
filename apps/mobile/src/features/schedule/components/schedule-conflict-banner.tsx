/**
 * The banner of the conflicts of the day.
 *
 * The banner says that the day carries a clash, when the clash sits and what
 * the engine can do about it. The button asks the server to settle the day:
 * the client never sends a time of its own, so an activity can never be
 * moved into a moment the user is not free.
 *
 * A day whose quota of the period is used up is a paywall and not a
 * failure, so the banner offers the prompt of the upgrade instead of an
 * error.
 */

import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import type { ScheduleConflict } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { ScheduleRadius, ScheduleSpacing } from "../scale";
import { useScheduleColors } from "../theme";

/**
 * The banner of the conflicts.
 */
export function ScheduleConflictBanner({
  conflicts,
  isResolving,
  onResolve,
  testID,
}: {
  /** The conflicts of the day, as the server found them. */
  conflicts: ScheduleConflict[];
  /** True while the server is settling the day. */
  isResolving: boolean;
  /** Ask the server to settle the day. */
  onResolve: () => void;
  testID?: string;
}) {
  const colors = useScheduleColors();
  const styles = useStyles();
  const { t } = useLocale();

  const first = conflicts[0];

  if (!first) {
    return null;
  }

  return (
    <View
      style={[styles.banner, { borderColor: colors.danger, backgroundColor: colors.surface }]}
      testID={testID}
    >
      <View style={styles.info}>
        <View style={styles.titleRow}>
          <View style={[styles.marker, { backgroundColor: colors.danger }]}>
            <AivoText style={[styles.markerText, { color: colors.canvas }]}>!</AivoText>
          </View>

          <AivoText style={[styles.title, { color: colors.danger }]}>
            {t("schedule.conflict.title")}
          </AivoText>
        </View>

        <AivoText style={[styles.detail, { color: colors.muted }]}>
          {t("stitch.schedule.conflict.detail", {
            start: first.startTime,
            end: first.endTime,
          })}
        </AivoText>

        {conflicts.length > 1 ? (
          <AivoText style={[styles.detail, { color: colors.muted }]}>
            {t("schedule.conflict.count", { count: conflicts.length })}
          </AivoText>
        ) : null}
      </View>

      <Pressable
        accessibilityLabel={t("stitch.schedule.conflict.autoFixLabel")}
        accessibilityRole="button"
        disabled={isResolving}
        onPress={onResolve}
        style={({ pressed }) => [
          styles.action,
          { borderColor: colors.brand },
          pressed && styles.pressed,
          isResolving && styles.disabled,
        ]}
        testID="schedule-resolve-conflicts"
      >
        <Ionicons color={colors.brand} name="sparkles" size={12} />

        <AivoText style={[styles.actionText, { color: colors.brand }]}>
          {isResolving
            ? t("stitch.schedule.conflict.busy")
            : t("stitch.schedule.conflict.autoFix")}
        </AivoText>
      </Pressable>
    </View>
  );
}

/**
 * The styles of the banner.
 */
function useStyles() {
  return StyleSheet.create({
    banner: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: ScheduleSpacing.sm,
      borderWidth: 1,
      borderRadius: ScheduleRadius.xl,
      padding: ScheduleSpacing.md,
    },
    info: {
      flex: 1,
      gap: 4,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    marker: {
      width: 18,
      height: 18,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
    },
    markerText: {
      ...Typography.caption,
      fontWeight: "800",
    },
    title: {
      ...Typography.small,
      fontWeight: "700",
    },
    detail: {
      ...Typography.caption,
    },
    action: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      borderWidth: 1,
      borderRadius: ScheduleRadius.pill,
      paddingHorizontal: ScheduleSpacing.md,
      paddingVertical: 6,
    },
    actionText: {
      ...Typography.caption,
      fontWeight: "700",
    },
    pressed: {
      opacity: 0.7,
    },
    disabled: {
      opacity: 0.5,
    },
  });
}
