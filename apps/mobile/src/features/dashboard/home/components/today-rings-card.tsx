import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";
import type { DayRing } from "../view-model";

import { HomeRing } from "./home-ring";

/**
 * The card of the day.
 *
 * The card shows the day against its three targets: what was eaten, how the
 * nutrition stands and how long the user trained. Every progress comes from
 * the server, and a value the data does not support stays missing instead of
 * showing a zero.
 */
export function TodayRingsCard({
  rings,
  weight,
  bmi,
  weightChange,
  testID,
}: {
  /** The three rings of the day. */
  rings: DayRing[];
  /** The weight of the user, already formatted. */
  weight: string;
  /** The body mass index of the user, already formatted. */
  bmi: string;
  /** The change of the weight over the period, already formatted. */
  weightChange: string | null;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const styles = useStyles();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]} testID={testID}>
      <View style={styles.header}>
        <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
          {t("dashboard.section.today")}
        </AivoText>

        <View style={[styles.live, { backgroundColor: colors.surfaceHigh }]}>
          <View style={[styles.dot, { backgroundColor: colors.brandSurface }]} />
          <AivoText style={[styles.liveText, { color: colors.muted }]}>
            {t("dashboard.home.live")}
          </AivoText>
        </View>
      </View>

      <View style={styles.rings} testID="home-today-rings">
        {rings.map((ring) => (
          <HomeRing
            caption={ring.caption}
            color={ring.color}
            key={ring.id}
            label={ring.label}
            progress={ring.progress}
            status={ring.statusLabel}
            testID={`home-ring-${ring.id}`}
            value={ring.value}
          />
        ))}
      </View>

      <View style={styles.tiles}>
        <View style={[styles.tile, { backgroundColor: colors.surfaceLow }]}>
          <View style={styles.tileBody}>
            <AivoText style={[styles.tileLabel, { color: colors.muted }]}>
              {t("dashboard.body.metric.weight")}
            </AivoText>
            <AivoText style={[styles.tileValue, { color: colors.ink }]}>{weight}</AivoText>
          </View>

          {weightChange ? (
            <View style={[styles.pill, { backgroundColor: colors.brandSurface }]}>
              <AivoText style={[styles.pillText, { color: colors.onBrand }]}>
                {weightChange}
              </AivoText>
            </View>
          ) : null}
        </View>

        <View style={[styles.tile, { backgroundColor: colors.surfaceLow }]}>
          <View style={styles.tileBody}>
            <AivoText style={[styles.tileLabel, { color: colors.muted }]}>
              {t("dashboard.body.metric.bmi")}
            </AivoText>
            <AivoText style={[styles.tileValue, { color: colors.ink }]}>{bmi}</AivoText>
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * The styles of the card of the day.
 */
function useStyles() {
  return StyleSheet.create({
    card: {
      borderRadius: HomeRadius.card,
      padding: HomeSpacing.lg,
      gap: HomeSpacing.lg,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: HomeSpacing.sm,
    },
    eyebrow: {
      ...Typography.eyebrow,
    },
    live: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: HomeSpacing.sm,
      paddingVertical: 6,
      borderRadius: HomeRadius.pill,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    liveText: {
      ...Typography.caption,
    },
    rings: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: HomeSpacing.sm,
    },
    tiles: {
      flexDirection: "row",
      gap: HomeSpacing.sm,
    },
    tile: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: HomeSpacing.sm,
      paddingHorizontal: HomeSpacing.md,
      paddingVertical: HomeSpacing.sm,
      borderRadius: HomeRadius.lg,
    },
    tileBody: {
      flexShrink: 1,
    },
    tileLabel: {
      ...Typography.caption,
    },
    tileValue: {
      ...Typography.subheading,
      fontWeight: "700",
    },
    pill: {
      paddingHorizontal: HomeSpacing.sm,
      paddingVertical: 4,
      borderRadius: HomeRadius.pill,
    },
    pillText: {
      ...Typography.caption,
      fontWeight: "700",
    },
  });
}
