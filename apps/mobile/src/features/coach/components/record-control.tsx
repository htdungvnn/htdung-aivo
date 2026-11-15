import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { MIN_TOUCH_TARGET } from "../theme";
import { CoachSpacing, CoachRadius } from "../scale";

import { AivoText } from "@/components/aivo-text";

/**
 * The record control of a session.
 *
 * The control is deliberately quiet when it is idle: a ring with a dot inside,
 * the way every camera reads. It turns into a filled stop button the moment
 * the recording starts, so the user always knows whether the video is being
 * kept.
 */

/**
 * The props of the record control.
 */
export type RecordControlProps = {
  /** Whether the camera is recording right now. */
  isRecording: boolean;
  /** Whether the recording is being written. */
  isSaving: boolean;
  /** Whether the control can be used. */
  isEnabled: boolean;
  /** The label of the action. */
  label: string;
  /** The label of the action that stops the recording. */
  stopLabel: string;
  /** The moment the recording started. */
  startedAt: string | null;
  /** The callback of the action. */
  onPress: () => void;
  /** The colors of the coach. */
  colors: {
    danger: string;
    muted: string;
  };
};

/**
 * The control that records the session.
 */
export function RecordControl({
  isRecording,
  isSaving,
  isEnabled,
  label,
  stopLabel,
  startedAt,
  onPress,
  colors,
}: RecordControlProps) {
  const elapsed = useElapsedSeconds(startedAt);
  const isIdle = !isRecording && !isSaving;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isRecording ? stopLabel : label}
      accessibilityState={{ disabled: !isEnabled, busy: isSaving }}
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
          {
            backgroundColor: isIdle ? "rgba(0,0,0,0.42)" : colors.danger,
            borderColor: colors.danger,
          },
        ]}
      >
        {isIdle ? (
          <View style={[styles.dot, { backgroundColor: colors.danger }]} />
        ) : (
          <Ionicons
            name={isSaving ? "hourglass-outline" : "stop"}
            size={isSaving ? 18 : 20}
            color="#FFFFFF"
          />
        )}
      </View>

      <AivoText
        style={[styles.label, { color: isRecording ? colors.danger : colors.muted }]}
      >
        {isSaving ? "..." : isRecording ? stopLabel : label}
      </AivoText>

      {startedAt && isRecording ? (
        <AivoText style={[styles.timer, { color: colors.muted }]}>
          {formatDuration(elapsed)}
        </AivoText>
      ) : null}
    </Pressable>
  );
}

/**
 * The length of a recording, as a clock.
 *
 * The timer is a clock, not a stopwatch with hundredths: the user only needs
 * to know how long the take is.
 */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60);

  return `${minutes}:${(seconds % 60).toString().padStart(2, "0")}`;
}

/**
 * The clock of the record control.
 *
 * The clock only runs while the recording runs, so an idle screen does not
 * wake the CPU every second.
 */
function useElapsedSeconds(startedAt: string | null): number {
  const [elapsed, setElapsed] = useState(0);
  const [readStartedAt, setReadStartedAt] = useState(startedAt);

  // The clock restarts when a new recording starts.
  if (startedAt !== readStartedAt) {
    setReadStartedAt(startedAt);
    setElapsed(0);
  }

  useEffect(() => {
    if (!startedAt) {
      return;
    }

    const timer = setInterval(() => {
      setElapsed((current) => current + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [startedAt]);

  return elapsed;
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
  dot: {
    width: 16,
    height: 16,
    borderRadius: CoachRadius.pill,
  },
  label: {
    fontSize: 11,
    fontWeight: "600",
  },
  timer: {
    fontSize: 11,
    fontVariant: ["tabular-nums"],
  },
});
