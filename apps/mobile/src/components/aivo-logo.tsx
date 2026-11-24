import { useId } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import {
  AIVO_BADGE_RADIUS,
  AIVO_BADGE_STROKE,
  AIVO_BRAND_NAME,
  AIVO_MARK_PATH,
  AIVO_MARK_VIEW_BOX,
} from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { useTheme } from "@/hooks/use-theme";

export type AivoLogoProps = {
  /** The size of the badge of the mark, in points. */
  size?: number;
  /** Shows the name of the brand next to the mark. */
  withName?: boolean;
  testID?: string;
};

/**
 * The logo of AIVO.
 *
 * The logo is the badge of the brand with the geometric mark inside it: a
 * translucent green tile with a hairline green border, and the sharp delta
 * peak painted with the gradient of the brand. It is the same badge the
 * landing page and the icon of the browser tab use.
 *
 * The geometry comes from `@aivo/theme`, so the two clients never drift
 * apart. Only the renderer differs: the Web app draws an inline SVG, this
 * component draws with `react-native-svg`.
 *
 * The name of the brand is never part of the mark: when the name is shown,
 * it is a text next to the badge, so a screen reader reads it.
 */
export function AivoLogo({
  size = 32,
  withName = false,
  testID,
}: AivoLogoProps) {
  const colors = useTheme();
  const gradientId = useId();

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="AIVO"
      style={[styles.container, { gap: size * 0.375 }]}
      testID={testID}
    >
      <View style={{ height: size, width: size }}>
        <Svg height={size} viewBox={AIVO_MARK_VIEW_BOX} width={size}>
          <Defs>
            <LinearGradient
              id={gradientId}
              x1="0%"
              x2="100%"
              y1="0%"
              y2="100%"
            >
              <Stop offset="0%" stopColor={colors.brand} />
              <Stop offset="100%" stopColor={colors.brandSurface} />
            </LinearGradient>
          </Defs>
          <Rect
            fill={colors.brand}
            fillOpacity={0.12}
            height={60}
            rx={AIVO_BADGE_RADIUS}
            stroke={colors.brand}
            strokeOpacity={0.4}
            strokeWidth={AIVO_BADGE_STROKE}
            width={60}
          />
          <Path d={AIVO_MARK_PATH} fill={`url(#${gradientId})`} />
        </Svg>
      </View>

      {withName ? (
        <AivoText style={[styles.name, { color: colors.ink }]}>
          {AIVO_BRAND_NAME}
        </AivoText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
  },
  name: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: 1,
  },
});
