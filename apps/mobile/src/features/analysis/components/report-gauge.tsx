import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";

import { useAnalysisColors } from "../theme";

/**
 * The gauge of the report.
 *
 * A gauge shows one share: the average of the period against its target. The
 * share comes from the server, and the gauge only bounds it to what it can
 * draw. A share the server could not produce stays missing, so the gauge
 * draws an empty track and the number says "missing" instead of reading as
 * a share of zero.
 */
export function ReportGauge({
  progress,
  value,
  label,
  testID,
}: {
  /** The progress the server sent, from 0 to 1. */
  progress: number | null;
  /** The number in the middle, already formatted. */
  value: string;
  /** The sentence a screen reader announces. */
  label: string;
  testID?: string;
}) {
  const colors = useAnalysisColors();

  const size = 64;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const fill = progress === null ? 0 : Math.min(1, Math.max(0, progress));

  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="progressbar"
      accessibilityValue={
        progress === null
          ? undefined
          : { min: 0, max: 100, now: Math.round(fill * 100) }
      }
      style={styles.root}
      testID={testID}
    >
      <View style={{ width: size, height: size }}>
        <Svg height={size} width={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            fill="none"
            r={radius}
            stroke={colors.surfaceHighest}
            strokeWidth={strokeWidth}
          />
          {fill > 0 ? (
            <Circle
              cx={size / 2}
              cy={size / 2}
              fill="none"
              r={radius}
              rotation="-90"
              origin={`${size / 2}, ${size / 2}`}
              stroke={colors.brand}
              strokeDasharray={`${circumference * fill} ${circumference}`}
              strokeLinecap="round"
              strokeWidth={strokeWidth}
            />
          ) : null}
        </Svg>

        <View pointerEvents="none" style={styles.center}>
          <AivoText style={[styles.value, { color: colors.ink }]}>
            {value}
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
  center: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  value: {
    ...Typography.label,
    fontWeight: "800",
  },
});
