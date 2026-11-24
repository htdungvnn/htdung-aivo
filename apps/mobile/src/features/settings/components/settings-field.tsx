import { StyleSheet, View, type ViewProps } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

import { useSettingsColors } from "@/features/settings/settings-theme";

/**
 * The field of the settings.
 *
 * The settings sit on the deep forest field of the brand, with a soft glow
 * at the top, so the settings read as one surface with the Home page and
 * the landing page.
 *
 * The glow is drawn once, in a `react-native-svg` gradient, because a
 * background image would cost a draw call on every frame of the scroll.
 */
export type SettingsFieldProps = ViewProps & {
  children: React.ReactNode;
};

export function SettingsField({ children, style, ...rest }: SettingsFieldProps) {
  const colors = useSettingsColors();

  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }, style]} {...rest}>
      <Svg height="320" pointerEvents="none" style={styles.glow} width="100%">
        <Defs>
          <RadialGradient
            cx="50%"
            cy="0%"
            id="settingsGlow"
            rx="80%"
            ry="100%"
          >
            <Stop offset="0%" stopColor={colors.brand} stopOpacity={0.16} />
            <Stop offset="55%" stopColor={colors.brand} stopOpacity={0.04} />
            <Stop offset="100%" stopColor={colors.canvas} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect fill="url(#settingsGlow)" height="320" width="100%" />
      </Svg>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  glow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
});
