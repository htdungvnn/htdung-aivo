import { TextInput, type TextInputInstance, type TextInputProps } from "react-native";

import { BRAND_FONT_FAMILY } from "@/constants/brand-font";

export type AivoInputProps = TextInputProps & {
  ref?: React.Ref<TextInputInstance>;
};

/**
 * The field of the app.
 *
 * A field carries the same typeface as a text, so the form of the app and
 * the rest of the interface read as one piece. The component adds the
 * typeface to the style of the caller, so a screen keeps the freedom to set
 * the size, the weight, the color and the padding of its field.
 */
export function AivoInput({ style, ...rest }: AivoInputProps) {
  return (
    <TextInput style={[{ fontFamily: BRAND_FONT_FAMILY }, style]} {...rest} />
  );
}
