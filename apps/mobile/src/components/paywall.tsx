import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The paywall of AIVO.
 *
 * The server decides whether a feature is available: it answers with
 * `BILLING_FEATURE_LOCKED` when the plan does not carry the feature and with
 * `BILLING_QUOTA_EXCEEDED` when the quota of the period is exhausted. The
 * panel is what the client shows in both cases, so the upgrade prompt of the
 * product always looks the same and always names the same next step.
 *
 * The copy comes from the caller: the primitive never carries a sentence of
 * the interface, and it never shows the raw message of a failure.
 *
 * The component is the Mobile equivalent of `Paywall` of `@aivo/ui`.
 */
export type PaywallProps = {
  /** The title of the panel. */
  title: string;
  /** The sentence that explains what happened. */
  description: string;
  /** The label of the action that opens the plans. */
  actionLabel: string;
  /** The action that opens the plans. */
  onAction: () => void;
  /** Extra content, such as the features an upgrade unlocks. */
  children?: ReactNode;
  /** The test id of the panel. */
  testID?: string;
};

export function Paywall({
  title,
  description,
  actionLabel,
  onAction,
  children,
  testID,
}: PaywallProps) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole="summary"
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.brand },
      ]}
      testID={testID}
    >
      <AivoText style={[styles.title, { color: colors.ink }]}>{title}</AivoText>

      <AivoText style={[styles.description, { color: colors.muted }]}>
        {description}
      </AivoText>

      {children}

      <View style={styles.action}>
        <Button
          label={actionLabel}
          onPress={onAction}
          size="sm"
          testID={testID ? `${testID}-action` : undefined}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    borderWidth: 1,
    gap: FeatureSpacing.sm,
    padding: 20,
  },
  title: {
    ...Typography.subheading,
  },
  description: {
    ...Typography.small,
  },
  action: {
    marginTop: FeatureSpacing.sm,
  },
});
