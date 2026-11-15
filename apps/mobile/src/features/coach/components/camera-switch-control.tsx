import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { CoachCameraFacing } from "@aivo/coach-content";

import { MIN_TOUCH_TARGET } from "../theme";
import { CoachSpacing, CoachRadius } from "../scale";
import { cameraSwitchIcon } from "./camera-switch";

import { AivoText } from "@/components/aivo-text";

/**
 * The control that turns the camera around.
 *
 * The control is quiet: a ring with the flip of a camera inside it. It is
 * disabled while the session records, because turning the camera around
 * rewrites the file that is being written and a half-written video is worse
 * than a video of one camera.
 */

/**
 * The props of the camera switch.
 */
export type CameraSwitchProps = {
  /** The camera that is looking at the user right now. */
  facing: CoachCameraFacing;
  /** Whether the control can be used. */
  isEnabled: boolean;
  /** The label of the camera the switch turns to. */
  label: string;
  /** The callback of the switch. */
  onPress: () => void;
  /** The colors of the coach. */
  colors: {
    muted: string;
    surface: string;
  };
};

/**
 * The camera switch of a session.
 */
export function CameraSwitch({
  facing,
  isEnabled,
  label,
  onPress,
  colors,
}: CameraSwitchProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !isEnabled }}
      disabled={!isEnabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.touch,
        { opacity: !isEnabled ? 0.45 : pressed ? 0.8 : 1 },
      ]}
    >
      <View
        style={[
          styles.button,
          { backgroundColor: colors.surface, borderColor: colors.muted },
        ]}
      >
        <Ionicons
          name={cameraSwitchIcon(facing)}
          size={20}
          color={colors.muted}
        />
      </View>

      <AivoText style={[styles.label, { color: colors.muted }]}>{label}</AivoText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  touch: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
    gap: CoachSpacing.xs,
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: CoachRadius.pill,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
  },
});
