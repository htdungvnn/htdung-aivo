import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Canvas, Path, Skia } from "@shopify/react-native-skia";
import { paletteFor, type ThemeMode } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";

import { fillOf } from "./chart-data";

/**
 * The ring of AIVO.
 *
 * A ring answers one question: how far today stands against its target.
 * The progress comes from the server; the ring never divides a value by a
 * target of its own. A missing progress draws the empty track and the value
 * says "missing", so a day without data never reads as a day at zero.
 *
 * The value and the caption sit in the middle of the ring, written with the
 * typeface of the app.
 */
export type AivoRingProps = {
  /** The progress the server sent, from 0 to 1 and beyond. */
  progress: number | null;
  /** The number in the middle, already formatted. */
  value: string;
  /** The line under the number, such as "of 2,000 kcal". */
  caption?: string;
  /** The name of the ring, under it. */
  label: string;
  /** The sentence a screen reader announces. */
  accessibilityLabel: string;
  /** The diameter of the ring, in points. */
  size?: number;
  /** The thickness of the stroke, in points. */
  strokeWidth?: number;
  /** The color of the progress. Defaults to the brand. */
  color?: string;
  mode: ThemeMode;
  testID?: string;
};

export function AivoRing({
  progress,
  value,
  caption,
  label,
  accessibilityLabel,
  size = 96,
  strokeWidth = 9,
  color,
  mode,
  testID,
}: AivoRingProps) {
  const colors = paletteFor(mode);
  const fill = fillOf(progress);

  const { track, arc } = useMemo(() => {
    const inset = strokeWidth / 2;
    const rect = Skia.XYWHRect(inset, inset, size - strokeWidth, size - strokeWidth);

    // Skia 2 builds an immutable path from a builder.
    const trackPath = Skia.PathBuilder.Make().addArc(rect, 0, 360).build();

    // The ring starts at the top, as a clock does.
    const arcPath = Skia.PathBuilder.Make()
      .addArc(rect, -90, 360 * (fill ?? 0))
      .build();

    return { track: trackPath, arc: arcPath };
  }, [fill, size, strokeWidth]);

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
      accessibilityValue={
        fill === null ? undefined : { min: 0, max: 100, now: Math.round(fill * 100) }
      }
      style={styles.root}
      testID={testID}
    >
      <View style={{ width: size, height: size }}>
        <Canvas style={StyleSheet.absoluteFill}>
          <Path
            color={colors.mist}
            path={track}
            strokeWidth={strokeWidth}
            style="stroke"
          />
          {fill !== null && fill > 0 ? (
            <Path
              color={color ?? colors.brand}
              path={arc}
              strokeCap="round"
              strokeWidth={strokeWidth}
              style="stroke"
            />
          ) : null}
        </Canvas>

        <View pointerEvents="none" style={styles.center}>
          <AivoText
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[styles.value, { color: colors.ink, maxWidth: size - strokeWidth * 3 }]}
          >
            {value}
          </AivoText>
          {caption ? (
            <AivoText
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[
                styles.caption,
                { color: colors.muted, maxWidth: size - strokeWidth * 3 },
              ]}
            >
              {caption}
            </AivoText>
          ) : null}
        </View>
      </View>

      <AivoText numberOfLines={1} style={[styles.label, { color: colors.muted }]}>
        {label}
      </AivoText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    gap: 8,
  },
  center: {
    ...StyleSheet.absoluteFill,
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
});
