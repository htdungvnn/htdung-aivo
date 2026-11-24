import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import type { NextAction } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";

import { nextActionReasonKey, nextActionTitleKey } from "../../view-model";

/**
 * The next action of the day.
 *
 * The Home screen used to open with a stack of equal cards, so the user had
 * to read all of them and decide what to do. This card answers that question
 * once: it shows the single thing the user should do next, why it matters
 * and a button that starts it.
 *
 * The action comes from the server. The screen never decides what the user
 * should do and never writes the sentence: the dictionary writes it in the
 * language of the visitor.
 */
export function TodayNextActionCard({
  action,
  onPress,
  testID,
}: {
  /** The action of the day, or `null` when the day carries no plan. */
  action: NextAction | null;
  /** Open the screen of the action. */
  onPress: (href: string) => void;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const styles = useStyles();

  if (!action) {
    return (
      <View
        style={[styles.card, { backgroundColor: colors.surface }]}
        testID={testID}
      >
        <View style={styles.eyebrowRow}>
          <Ionicons color={colors.brand} name="navigate-circle" size={16} />
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("dashboard.next.section")}
          </AivoText>
        </View>

        <AivoText style={[styles.reason, { color: colors.muted }]}>
          {t("dashboard.next.empty")}
        </AivoText>
      </View>
    );
  }

  const isComplete = action.kind === "day_complete";
  const title = t(
    nextActionTitleKey(action.kind),
    action.values.current === undefined || action.values.current === null
      ? undefined
      : { current: action.values.current },
  );

  const reason = t(
    nextActionReasonKey(action.kind, action.values),
    action.values.current === undefined || action.values.current === null
      ? undefined
      : { current: action.values.current },
  );

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }]}
      testID={testID}
    >
      <View style={styles.eyebrowRow}>
        <Ionicons
          color={colors.brand}
          name={isComplete ? "checkmark-circle" : "navigate-circle"}
          size={16}
        />
        <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
          {t("dashboard.next.section")}
        </AivoText>
      </View>

      <AivoText style={[styles.title, { color: colors.ink }]} testID="home-next-action-title">
        {title}
      </AivoText>

      <AivoText style={[styles.reason, { color: colors.muted }]} testID="home-next-action-reason">
        {reason}
      </AivoText>

      <Pressable
        accessibilityRole="link"
        onPress={() => onPress(action.href)}
        style={({ pressed }) => [
          styles.cta,
          {
            backgroundColor: colors.brandSurface,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
        testID="home-next-action-cta"
      >
        <AivoText style={[styles.ctaText, { color: colors.onBrand }]}>
          {t("dashboard.next.cta")}
        </AivoText>
        <Ionicons color={colors.onBrand} name="arrow-forward" size={18} />
      </Pressable>
    </View>
  );
}

/**
 * The styles of the card of the next action.
 */
function useStyles() {
  return StyleSheet.create({
    card: {
      borderRadius: HomeRadius.card,
      padding: HomeSpacing.lg,
      gap: HomeSpacing.sm,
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
    title: {
      ...Typography.title,
    },
    reason: {
      ...Typography.small,
    },
    cta: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: HomeSpacing.xs,
      minHeight: 48,
      marginTop: HomeSpacing.xs,
      paddingHorizontal: HomeSpacing.lg,
      borderRadius: HomeRadius.pill,
    },
    ctaText: {
      ...Typography.label,
      fontWeight: "700",
    },
  });
}
