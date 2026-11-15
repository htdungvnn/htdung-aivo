import { StyleSheet, type TextProps } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { ThemeColor } from "@/constants/theme";
import { Typography } from "@/constants/typography";
import { useTheme } from "@/hooks/use-theme";

export type ThemedTextProps = TextProps & {
  /**
   * The role of the text.
   *
   * The roles come from the type scale of the product, so a screen asks for
   * a role and never for a size. The role `default` is the body.
   */
  type?:
    | "display"
    | "title"
    | "heading"
    | "subheading"
    | "default"
    | "small"
    | "caption"
    | "eyebrow"
    | "metric"
    | "label"
    | "link"
    | "linkPrimary"
    /** The former name of `subheading`. */
    | "subtitle"
    /** The former name of `small`. */
    | "smallBold";
  themeColor?: ThemeColor;
};

export function ThemedText({
  style,
  type = "default",
  themeColor,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();

  return (
    <AivoText
      style={[
        { color: theme[themeColor ?? "text"] },
        styles[type],
        type === "linkPrimary" ? { color: theme.brand } : null,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  display: Typography.display,
  title: Typography.title,
  heading: Typography.heading,
  subheading: Typography.subheading,
  subtitle: Typography.subheading,
  default: Typography.body,
  small: Typography.small,
  smallBold: {
    ...Typography.small,
    fontWeight: "700",
  },
  caption: Typography.caption,
  eyebrow: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
  },
  metric: Typography.metric,
  label: Typography.label,
  link: {
    ...Typography.small,
    textDecorationLine: "underline",
  },
  linkPrimary: {
    ...Typography.small,
    textDecorationLine: "underline",
  },
});
