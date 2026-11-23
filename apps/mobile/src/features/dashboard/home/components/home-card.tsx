import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";

/**
 * The card of the Home dashboard.
 *
 * The card is the one surface of the page: a deep forest block with a
 * generous radius. It never carries a sentence of its own: the title and
 * the action come from the caller.
 */
export function HomeCard({
  title,
  icon,
  trailing,
  children,
  testID,
}: {
  /** The eyebrow of the card. */
  title?: string;
  /** The icon of the eyebrow. */
  icon?: React.ReactNode;
  /** The element at the end of the header row. */
  trailing?: React.ReactNode;
  children: React.ReactNode;
  testID?: string;
}) {
  const colors = useHomeColors();
  const styles = useStyles();

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }]}
      testID={testID}
    >
      {title ? (
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            {icon}
            <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
              {title}
            </AivoText>
          </View>

          {trailing}
        </View>
      ) : null}

      {children}
    </View>
  );
}

/**
 * The styles of the card.
 */
function useStyles() {
  return useMemo(
    () =>
      StyleSheet.create({
        card: {
          borderRadius: HomeRadius.card,
          padding: HomeSpacing.lg,
          gap: HomeSpacing.md,
        },
        header: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: HomeSpacing.sm,
        },
        headerTitle: {
          flexDirection: "row",
          alignItems: "center",
          gap: HomeSpacing.sm,
          flexShrink: 1,
        },
        eyebrow: {
          ...Typography.eyebrow,
          flexShrink: 1,
        },
      }),
    [],
  );
}
