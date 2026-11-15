import { Pressable, StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { paletteFor } from "@aivo/theme";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The failure with a way out.
 *
 * The state is shown when the screen could not load its data. The copy comes
 * from the caller, so the primitive never carries a sentence of the
 * interface and never shows the raw message of a failure.
 *
 * The component is the Mobile equivalent of `ErrorState` of `@aivo/ui`.
 */
export type ErrorStateProps = {
  title: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  testID?: string;
};

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
  testID,
}: ErrorStateProps) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View style={styles.container} testID={testID}>
      <AivoText style={[styles.title, { color: colors.ink }]}>{title}</AivoText>

      {description ? (
        <AivoText style={[styles.description, { color: colors.muted }]}>
          {description}
        </AivoText>
      ) : null}

      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={[styles.retry, { borderColor: colors.line }]}
          testID={testID ? `${testID}-retry` : undefined}
        >
          <AivoText style={[styles.retryText, { color: colors.ink }]}>
            {retryLabel}
          </AivoText>
        </Pressable>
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
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  retry: {
    marginTop: FeatureSpacing.sm,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: FeatureRadius.pill,
    borderWidth: 1,
    paddingHorizontal: FeatureSpacing.lg,
  },
  retryText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
