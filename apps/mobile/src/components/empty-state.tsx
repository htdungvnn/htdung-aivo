import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { FeatureSpacing } from "@/constants/feature-scale";
import { paletteFor } from "@aivo/theme";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The invitation to act.
 *
 * The state is shown when the screen has nothing to show yet. The copy and
 * the action come from the caller, so the primitive never carries a sentence
 * of the interface.
 *
 * The component is the Mobile equivalent of `EmptyState` of `@aivo/ui`.
 */
export type EmptyStateProps = {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  testID?: string;
};

export function EmptyState({
  title,
  description,
  action,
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

      {action ? <View style={styles.action}>{action}</View> : null}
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
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  action: {
    marginTop: FeatureSpacing.sm,
  },
});
