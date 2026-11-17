import { TextInput, type TextInputInstance, type TextInputProps } from "react-native";
import { paletteFor } from "@aivo/theme";

import { BRAND_FONT_FAMILY } from "@/constants/brand-font";
import { useThemeMode } from "@/features/settings/theme-provider";

export type AivoInputProps = TextInputProps & {
  ref?: React.Ref<TextInputInstance>;
};

/**
 * The field of the app.
 *
 * A field carries the same typeface as a text, so the form of the app and
 * the rest of the interface read as one piece.
 *
 * The typed text starts from the ink of the theme and the placeholder from
 * its muted color, so a field never types black on the navy canvas. The
 * style and the props of the caller come last, so a screen keeps the freedom
 * to set the size, the weight, the color and the padding of its field.
 */
export function AivoInput({ style, placeholderTextColor, ...rest }: AivoInputProps) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <TextInput
      placeholderTextColor={placeholderTextColor ?? colors.muted}
      style={[{ fontFamily: BRAND_FONT_FAMILY, color: colors.ink }, style]}
      {...rest}
    />
  );
}
