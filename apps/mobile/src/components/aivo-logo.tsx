import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import {
  AIVO_BRAND_NAME,
  AIVO_MARK_PATH,
  AIVO_MARK_VIEW_BOX,
} from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { useTheme } from "@/hooks/use-theme";

export type AivoLogoProps = {
  /** The size of the tile of the mark, in points. */
  size?: number;
  /** The size of the mark inside the tile, in points. */
  markSize?: number;
  /** Shows the name of the brand next to the mark. */
  withName?: boolean;
  testID?: string;
};

/**
 * The logo of AIVO.
 *
 * The mark is the same shape the Web app draws: the green letterform inside
 * the navy tile. The geometry comes from `@aivo/theme`, so the two clients
 * never drift apart. Only the renderer differs: the Web app draws an inline
 * SVG, this component draws with `react-native-svg`.
 *
 * The name of the brand is never part of the mark: when the name is shown,
 * it is a text next to the tile, so a screen reader reads it.
 */
export function AivoLogo({
  size = 32,
  markSize,
  withName = false,
  testID,
}: AivoLogoProps) {
  const colors = useTheme();
  const mark = markSize ?? Math.round(size * 0.6875);

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="AIVO"
      style={[styles.container, { gap: size * 0.375 }]}
      testID={testID}
    >
      <View
        style={[
          styles.tile,
          {
            backgroundColor: colors.brandDeep,
            borderRadius: Math.round(size * 0.25),
            height: size,
            width: size,
          },
        ]}
      >
        <Svg height={mark} viewBox={AIVO_MARK_VIEW_BOX} width={mark}>
          <Path d={AIVO_MARK_PATH} fill={colors.mark} fillRule="evenodd" />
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
  tile: {
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: 1,
  },
});
