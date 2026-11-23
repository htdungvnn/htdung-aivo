import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";

import { useHomeColors } from "../theme";

/**
 * The ring of the Home dashboard.
 *
 * A ring answers one question: how far the day stands against its target.
 * The progress comes from the server; the ring never divides a value by a
 * target of its own. A missing progress draws the empty track, so a day
 * without data never reads as a day at zero.
 */
export function HomeRing({
  progress,
  value,
  caption,
  label,
  status,
  color,
  accessibilityLabel,
  size = 80,
  strokeWidth = 8,
  testID,
}: {
  /** The progress the server sent, from 0 to 1 and beyond. */
  progress: number | null;
  /** The number in the middle, already formatted. */
  value: string;
  /** The line under the number, such as "/ 2.265 kcal". */
  caption?: string;
  /** The name of the ring, under it. */
  label?: string;
  /** The state of the ring against its target, under the name. */
  status?: string;
  /** The color of the progress. Defaults to the brand. */
  color?: string;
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
    if (progress === null || Number.isNaN(progress)) {
      return circumference;
    }

    const fill = Math.min(1, Math.max(0, progress));

    return circumference * (1 - fill);
  }, [circumference, progress]);

  const hasProgress = progress !== null && !Number.isNaN(progress) && progress > 0;

  return (
    <View
      accessibilityLabel={accessibilityLabel ?? `${label ?? ""}: ${value}`}
      accessibilityRole="progressbar"
      accessibilityValue={
        hasProgress
          ? { min: 0, max: 100, now: Math.round(Math.min(1, progress) * 100) }
          : undefined
      }
      style={styles.root}
      testID={testID}
    >
      <View style={{ width: size, height: size }}>
        <Svg height={size} width={size} style={styles.svg}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            fill="none"
            r={radius}
            stroke={colors.surfaceLowest}
            strokeWidth={strokeWidth}
          />
          {hasProgress ? (
            <Circle
              cx={size / 2}
              cy={size / 2}
              fill="none"
              r={radius}
              rotation={-90}
              origin={`${size / 2}, ${size / 2}`}
              stroke={color ?? colors.brand}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={offset}
              strokeLinecap="round"
              strokeWidth={strokeWidth}
            />
          ) : null}
        </Svg>

        <View pointerEvents="none" style={styles.center}>
          <AivoText
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[styles.value, { color: colors.ink, maxWidth: size - strokeWidth * 2 }]}
          >
            {value}
          </AivoText>
          {caption ? (
            <AivoText
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[
                styles.caption,
                { color: colors.muted, maxWidth: size - strokeWidth * 2 },
              ]}
            >
              {caption}
            </AivoText>
          ) : null}
        </View>
      </View>

      {label ? (
        <AivoText numberOfLines={1} style={[styles.label, { color: colors.ink }]}>
          {label}
        </AivoText>
      ) : null}

      {status ? (
        <AivoText numberOfLines={1} style={[styles.status, { color: colors.brand }]}>
          {status}
        </AivoText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    gap: 6,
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
    ...Typography.subheading,
    fontWeight: "800",
    textAlign: "center",
  },
  caption: {
    ...Typography.caption,
    textAlign: "center",
  },
  label: {
    ...Typography.caption,
    fontWeight: "600",
  },
  status: {
    ...Typography.caption,
    fontWeight: "600",
  },
});
