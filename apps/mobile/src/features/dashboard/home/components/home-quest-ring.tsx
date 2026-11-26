import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";

import { useHomeColors } from "../theme";

/**
 * The ring of the missions of the day.
 *
 * The ring answers one question: how many missions of the day are done. The
 * count comes from the server, so the ring never counts the missions
 * itself: it only draws the share the server already sent.
 *
 * The ring is smaller than the ring of the nutrition, because it sits next
 * to a title and not above a card.
 */
export function HomeQuestRing({
  completed,
  total,
  accessibilityLabel,
  size = 64,
  strokeWidth = 6,
  testID,
}: {
  /** The number of missions that are done. */
  completed: number;
  /** The number of missions of the day. */
  total: number;
  /** The sentence a screen reader announces. */
  accessibilityLabel?: string;
  /** The diameter of the ring, in points. */
  size?: number;
  /** The thickness of the stroke, in points. */
  strokeWidth?: number;
  testID?: string;
}) {
  const colors = useHomeColors();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const offset = useMemo(() => {
    if (total <= 0) {
      return circumference;
    }

    const fill = Math.min(1, Math.max(0, completed / total));

    return circumference * (1 - fill);
  }, [circumference, completed, total]);

  const hasProgress = total > 0 && completed > 0;

  return (
    <View
      accessibilityLabel={accessibilityLabel ?? `${completed}/${total}`}
      accessibilityRole="progressbar"
      accessibilityValue={
        hasProgress
          ? { min: 0, max: 100, now: Math.round((completed / total) * 100) }
          : undefined
      }
      style={styles.root}
      testID={testID}
    >
      <View style={{ width: size, height: size }}>
        <Svg height={size} style={styles.svg} width={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            fill="none"
            r={radius}
            stroke={colors.surfaceHighest}
            strokeWidth={strokeWidth}
          />
          {hasProgress ? (
            <Circle
              cx={size / 2}
              cy={size / 2}
              fill="none"
              origin={`${size / 2}, ${size / 2}`}
              r={radius}
              rotation={-90}
              stroke={colors.brand}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={offset}
              strokeLinecap="round"
              strokeWidth={strokeWidth}
            />
          ) : null}
        </Svg>

        <View pointerEvents="none" style={styles.center}>
          <AivoText
            style={[styles.value, { color: colors.ink }]}
            testID={testID ? `${testID}-value` : undefined}
          >
            {completed}/{total}
          </AivoText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    justifyContent: "center",
  },
  svg: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  center: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  value: {
    ...Typography.caption,
    fontWeight: "700",
    textAlign: "center",
  },
});
