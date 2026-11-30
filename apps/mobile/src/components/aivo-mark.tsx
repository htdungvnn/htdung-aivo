/**
 * The AIVO mark.
 *
 * The geometry lives in `packages/theme`, so the Web app and the Mobile app
 * draw the same logo. The Web app renders it as an SVG and the Mobile app
 * renders it with `react-native-svg`.
 *
 * The lockup uses native text instead of SVG text: React Native renders
 * the wordmark with the platform font, which stays crisp at any scale and
 * picks up the system weight.
 */

import { StyleSheet, Text, View } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";
import {
  LOCKUP_BADGE,
  LOCKUP_TAGLINE,
  LOCKUP_TEXT,
  LOCKUP_VIEWBOX,
  MARK_COLORS,
  MARK_GEOMETRY,
  MARK_VIEWBOX,
} from "@aivo/theme";

/**
 * The gradient of the glyph.
 *
 * `react-native-svg` matches the id, so the same id is reused in both
 * renderers of the mark.
 */
const GRADIENT_ID = "aivoOrangeGrad";
const LOCKUP_GRADIENT_ID = "aivoOrangeCleanGrad";

export const AivoMark = ({ size = 32 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox={`0 0 ${MARK_VIEWBOX} ${MARK_VIEWBOX}`}>
    <Defs>
      <LinearGradient id={GRADIENT_ID} x1="0%" y1="0%" x2="100%" y2="100%">
        <Stop offset="0%" stopColor={MARK_COLORS.gradientStart} />
        <Stop offset="100%" stopColor={MARK_COLORS.gradientEnd} />
      </LinearGradient>
    </Defs>
    <Rect
      x={MARK_GEOMETRY.badge.x}
      y={MARK_GEOMETRY.badge.y}
      width={MARK_GEOMETRY.badge.width}
      height={MARK_GEOMETRY.badge.height}
      rx={MARK_GEOMETRY.badge.rx}
      fill={MARK_COLORS.badgeFill}
      fillOpacity={MARK_COLORS.badgeFillOpacity}
      stroke={MARK_COLORS.badgeFill}
      strokeOpacity={MARK_COLORS.badgeStrokeOpacity}
      strokeWidth={3}
    />
    <Path d={MARK_GEOMETRY.glyph} fill={`url(#${GRADIENT_ID})`} />
  </Svg>
);

export const AivoLogo = ({ height = 40 }: { height?: number }) => {
  const badgeSize = (height / LOCKUP_VIEWBOX.height) * LOCKUP_BADGE.size;
  const scale = height / LOCKUP_VIEWBOX.height;
  const wordmarkSize = LOCKUP_TEXT.wordmark.fontSize * scale;
  const taglineSize = LOCKUP_TEXT.tagline.fontSize * scale;

  return (
    <View
      accessibilityLabel="AIVO"
      accessibilityRole="image"
      style={[styles.logo, { height }]}
    >
      <Svg width={badgeSize} height={badgeSize} viewBox="0 0 60 60">
        <Defs>
          <LinearGradient
            id={LOCKUP_GRADIENT_ID}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <Stop offset="0%" stopColor={MARK_COLORS.gradientStart} />
            <Stop offset="100%" stopColor={MARK_COLORS.gradientEnd} />
          </LinearGradient>
        </Defs>
        <Rect
          width={LOCKUP_BADGE.size}
          height={LOCKUP_BADGE.size}
          rx={LOCKUP_BADGE.rx}
          fill={MARK_COLORS.badgeFill}
          fillOpacity={MARK_COLORS.badgeFillOpacity}
          stroke={MARK_COLORS.badgeFill}
          strokeOpacity={MARK_COLORS.badgeStrokeOpacity}
          strokeWidth={1.5}
        />
        <Path
          d="M30 14 C31.1 14 32.1 14.7 32.5 15.7 L45 44 C45.5 45.1 44.8 46.5 43.6 46.7 C43.2 46.8 42.8 46.7 42.5 46.5 L34.5 41.5 C31.7 39.8 28.3 39.8 25.5 41.5 L17.5 46.5 C16.4 47.2 14.9 46.5 14.7 45.2 C14.6 44.8 14.7 44.4 14.9 44 L27.5 15.7 C27.9 14.7 28.9 14 30 14 Z"
          fill={`url(#${LOCKUP_GRADIENT_ID})`}
        />
      </Svg>

      <View style={styles.text}>
        <Text
          allowFontScaling={false}
          style={[styles.wordmark, { fontSize: wordmarkSize }]}
        >
          AIVO
        </Text>
        <Text
          allowFontScaling={false}
          style={[styles.tagline, { fontSize: taglineSize }]}
        >
          {LOCKUP_TAGLINE}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  logo: {
    alignItems: "center",
    flexDirection: "row",
  },
  text: {
    marginLeft: 10,
  },
  wordmark: {
    color: MARK_COLORS.wordmark,
    fontWeight: "800",
    letterSpacing: -0.6,
    lineHeight: 36,
  },
  tagline: {
    color: MARK_COLORS.tagline,
    fontWeight: "600",
    letterSpacing: 1.9,
    lineHeight: 12,
    marginTop: -2,
  },
});
