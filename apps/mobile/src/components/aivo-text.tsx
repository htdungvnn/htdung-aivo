import { Text, type TextProps } from "react-native";
import { paletteFor } from "@aivo/theme";

import { BRAND_FONT_FAMILY } from "@/constants/brand-font";
import { useThemeMode } from "@/features/settings/theme-provider";

export type AivoTextProps = TextProps;

/**
 * The text of the app.
 *
 * Every text of the Mobile app renders through this component, so the
 * typeface of the product is applied in one place. A screen never names a
 * typeface of its own: the brand typeface is the only one.
 *
 * The text starts from the ink of the theme. A text without a color of its
 * own used to take the default of React Native, which is black, so it
 * disappeared on the navy canvas of the dark theme. The style of the caller
 * comes last, so a screen keeps the freedom to set the size, the weight and
 * the color of its text.
 */
export function AivoText({ style, ...rest }: AivoTextProps) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <Text
      style={[{ fontFamily: BRAND_FONT_FAMILY, color: colors.ink }, style]}
      {...rest}
    />
  );
}
