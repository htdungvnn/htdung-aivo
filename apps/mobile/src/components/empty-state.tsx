import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The invitation to act.
 *
 * The state is shown when the screen has nothing to show yet. The copy and
 * the action come from the caller, so the primitive never carries a sentence
 * of the interface.
 *
 * The state always offers a way forward: an empty screen is an invitation
 * to act, never a dead end.
 *
 * The component is the Mobile equivalent of `EmptyState` of `@aivo/ui`.
 */
export type EmptyStateProps = {
  title?: string;
  description?: string;
  /** The label of the action that fills the screen. */
  actionLabel?: string;
  /** What happens when the action is pressed. */
  onAction?: () => void;
  testID?: string;
};

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  testID,
}: EmptyStateProps) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View style={styles.container} testID={testID}>
      {title ? (
        <AivoText style={[styles.title, { color: colors.ink }]}>{title}</AivoText>
      ) : null}

      {description ? (
        <AivoText style={[styles.description, { color: colors.muted }]}>
          {description}
        </AivoText>
      ) : null}

      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button label={actionLabel} onPress={onAction} size="sm" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: FeatureSpacing.sm,
    paddingVertical: FeatureSpacing.xl,
  },
  title: {
    ...Typography.subheading,
    textAlign: "center",
  },
  description: {
    ...Typography.small,
    textAlign: "center",
  },
  action: {
    marginTop: FeatureSpacing.sm,
  },
});
