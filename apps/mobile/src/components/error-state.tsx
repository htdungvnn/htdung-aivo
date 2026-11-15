import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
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
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={styles.container}
      testID={testID}
    >
      <AivoText style={[styles.title, { color: colors.ink }]}>{title}</AivoText>

      {description ? (
        <AivoText style={[styles.description, { color: colors.muted }]}>
          {description}
        </AivoText>
      ) : null}

      {onRetry && retryLabel ? (
        <View style={styles.retry}>
          <Button
            label={retryLabel}
            onPress={onRetry}
            size="sm"
            testID={testID ? `${testID}-retry` : undefined}
            variant="secondary"
          />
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
  retry: {
    marginTop: FeatureSpacing.sm,
  },
});
