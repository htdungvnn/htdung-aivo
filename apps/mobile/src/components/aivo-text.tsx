import { Text, type TextProps } from "react-native";

import { BRAND_FONT_FAMILY } from "@/constants/brand-font";

export type AivoTextProps = TextProps;

/**
 * The text of the app.
 *
 * Every text of the Mobile app renders through this component, so the
 * typeface of the product is applied in one place. A screen never names a
 * typeface of its own: the brand typeface is the only one.
 *
 * The component adds the typeface to the style of the caller, so a screen
 * keeps the freedom to set the size, the weight and the color of its text.
 */
export function AivoText({ style, ...rest }: AivoTextProps) {
  return <Text style={[{ fontFamily: BRAND_FONT_FAMILY }, style]} {...rest} />;
}
