import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The notice of an undone action.
 *
 * The notice stays on the screen for a while and then goes away by itself.
 * It never blocks the day: the user keeps working while it is there.
 *
 * The component is the Mobile equivalent of `UndoNotice` of the Web app.
 */
export function UndoNotice({
  message,
  actionLabel,
  onAction,
  onExpire,
  durationMs,
}: {
  /** The sentence the notice shows. */
  message: string;
  /** The label of the action that takes the change back. */
  actionLabel: string;
  /** The action that takes the change back. */
  onAction: () => void;
  /** The action that runs when the notice goes away. */
  onExpire: () => void;
  /** How long the notice stays, in milliseconds. */
  durationMs: number;
}) {
  const insets = useSafeAreaInsets();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  useEffect(() => {
    const timer = setTimeout(() => onExpire(), durationMs);

    return () => clearTimeout(timer);
  }, [durationMs, onExpire]);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: insets.bottom + FeatureSpacing.xl }]}
      testID="schedule-undo-notice"
    >
      <View style={[styles.bar, { backgroundColor: colors.ink }]}>
        <AivoText style={[styles.message, { color: colors.canvas }]}>
          {message}
        </AivoText>

        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [
            styles.action,
            pressed && styles.pressed,
          ]}
          testID="schedule-undo-action"
        >
          <AivoText style={[styles.actionText, { color: colors.canvas }]}>
            {actionLabel}
          </AivoText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: FeatureSpacing.lg,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.md,
    borderRadius: FeatureRadius.pill,
    paddingVertical: FeatureSpacing.md,
    paddingHorizontal: FeatureSpacing.lg,
  },
  message: {
    ...Typography.small,
    flexShrink: 1,
  },
  action: {
    minHeight: 44,
    justifyContent: "center",
  },
  actionText: {
    ...Typography.small,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  pressed: {
    opacity: 0.7,
  },
});
