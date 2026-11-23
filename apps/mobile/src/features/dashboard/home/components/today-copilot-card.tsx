import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import {
  HOME_SCORE_RING_SIZE,
  HOME_SCORE_RING_STROKE,
  HomeRadius,
  HomeSpacing,
} from "../scale";
import { useHomeColors } from "../theme";

import { HomeRing } from "./home-ring";

/**
 * The card of the AI co-pilot.
 *
 * The card shows the AIVO score of the day as a ring and the brief of the
 * day, so the user sees the number and what shaped it. The score comes from
 * the server and the brief carries its kind and its numbers, never a
 * sentence.
 */
export function TodayCopilotCard({
  score,
  brief,
  onAsk,
  testID,
}: {
  /** The score of the day, from 0 to 100, or `null` when it is missing. */
  score: number | null;
  /** The brief of the day, already written for the visitor. */
  brief: string[];
  /** Open the coach. */
  onAsk: () => void;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const styles = useStyles();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]} testID={testID}>
      <View style={styles.head}>
        <HomeRing
          accessibilityLabel={t("dashboard.home.coach.title")}
          color={colors.brand}
          progress={score === null ? null : score / 100}
          size={HOME_SCORE_RING_SIZE}
          strokeWidth={HOME_SCORE_RING_STROKE}
          testID="home-score-ring"
          value={score === null ? "—" : String(score)}
        />

        <View style={styles.headBody}>
          <View style={styles.eyebrowRow}>
            <Ionicons color={colors.brand} name="sparkles" size={16} />
            <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
              {t("dashboard.home.section.coach")}
            </AivoText>
          </View>

          {brief.length === 0 ? (
            <AivoText style={[styles.brief, { color: colors.muted }]}>
              {t("dashboard.home.coach.ready")}
            </AivoText>
          ) : (
            brief.map((sentence, index) => (
              <AivoText
                key={`${index}-${sentence}`}
                style={[styles.brief, { color: colors.ink }]}
                testID="home-brief-item"
              >
                {sentence}
              </AivoText>
            ))
          )}
        </View>
      </View>

      <View style={[styles.footer, { borderTopColor: colors.line }]}>
        <AivoText style={[styles.footerText, { color: colors.muted }]}>
          {t("dashboard.home.coach.ready")}
        </AivoText>

        <Pressable
          accessibilityRole="link"
          onPress={onAsk}
          style={styles.ask}
          testID="home-ask-aivo"
        >
          <AivoText style={[styles.askText, { color: colors.brand }]}>
            {t("dashboard.home.coach.ask")}
          </AivoText>
          <Ionicons color={colors.brand} name="chevron-forward" size={16} />
        </Pressable>
      </View>
    </View>
  );
}

/**
 * The styles of the card of the AI co-pilot.
 */
function useStyles() {
  return StyleSheet.create({
    card: {
      borderRadius: HomeRadius.card,
      padding: HomeSpacing.lg,
      gap: HomeSpacing.md,
    },
    head: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.md,
    },
    headBody: {
      flex: 1,
      gap: HomeSpacing.xs,
    },
    eyebrowRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.xs,
    },
    eyebrow: {
      ...Typography.eyebrow,
      flexShrink: 1,
    },
    brief: {
      ...Typography.small,
    },
    footer: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: HomeSpacing.sm,
      borderTopWidth: 1,
      paddingTop: HomeSpacing.md,
    },
    footerText: {
      ...Typography.caption,
      flexShrink: 1,
    },
    ask: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
      minHeight: 44,
      justifyContent: "center",
    },
    askText: {
      ...Typography.label,
      fontWeight: "700",
    },
  });
}
