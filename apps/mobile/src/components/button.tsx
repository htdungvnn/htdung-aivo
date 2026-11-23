import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The variants of the button.
 *
 * `primary` carries the one action of a screen, `secondary` carries the
 * action that stands next to it, `ghost` carries the action that stays out
 * of the way and `accent` carries the one action that the accent of the
 * screen marks.
 *
 * The contract is the one of `Button` of `@aivo/ui`, so the two clients
 * offer the same weights and the same radius. The accent has no Web
 * counterpart, because the accent is the loud block of the Mobile app.
 */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "accent";

/**
 * The sizes of the button.
 *
 * The smallest size is never smaller than a touch target of 44 points.
 */
export type ButtonSize = "sm" | "md" | "lg";

/**
 * The colors of the button.
 *
 * The button follows the theme of the app by default. A page that carries
 * its own field (the Plan page) passes the colors of its own palette, so the
 * one action of the page never sits on a field it does not belong to.
 */
export type ButtonPalette = {
  /** The ink on top of the `brandSurface` surface. */
  onBrandSurface: string;
  /** The solid green background of the primary action. */
  brandSurface: string;
  /** The loud block of the accent action. */
  accent: string;
  /** The ink on top of the `accent` surface. */
  accentInk: string;
  /** The ink of the secondary action. */
  ink: string;
  /** The readable green of the ghost action. */
  brand: string;
  /** The surface of the secondary action. */
  surface: string;
  /** A hairline border. */
  line: string;
};

export type ButtonProps = {
  /** The sentence of the button. It comes from the caller. */
  label: string;
  /** What happens when the button is pressed. */
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  /** Rendered before the label, e.g. an icon. */
  icon?: React.ReactNode;
  /** Rendered after the label. */
  trailingIcon?: React.ReactNode;
  /** The style of the surface of the button. */
  style?: StyleProp<ViewStyle>;
  /** The colors of the button. Defaults to the theme of the app. */
  palette?: ButtonPalette;
  testID?: string;
};

/**
 * The button of the product.
 *
 * The button never carries a sentence of its own and never decides what
 * happens when it is pressed: the copy and the action come from the caller.
 *
 * The component is the Mobile equivalent of `Button` of `@aivo/ui`. The two
 * never share an implementation: one renders DOM elements, the other renders
 * React Native elements.
 */
export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  icon,
  trailingIcon,
  style,
  palette,
  testID,
}: ButtonProps) {
  const { mode } = useThemeMode();
  const theme = paletteFor(mode);

  /**
   * The colors of the button.
   *
   * A page that carries its own field passes its own palette. Every other
   * caller reads the theme of the app, so the button always matches the
   * surface it sits on.
   */
  const colors = useMemo(
    () =>
      palette ?? {
        onBrandSurface: theme.onBrandSurface,
        brandSurface: theme.brandSurface,
        accent: theme.accent,
        accentInk: theme.accentInk,
        ink: theme.ink,
        brand: theme.brand,
        surface: theme.surface,
        line: theme.line,
      },
    [palette, theme],
  );

  const styles = useMemo(() => createStyles(colors), [colors]);

  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[size],
        styles[variant],
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
      testID={testID}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variantColor(variant, colors)}
          />
        ) : (
          icon
        )}

        <AivoText
          numberOfLines={1}
          style={[
            styles.label,
            { color: variantColor(variant, colors) },
          ]}
        >
          {label}
        </AivoText>

        {trailingIcon}
      </View>
    </Pressable>
  );
}

/**
 * The color of the label of a variant.
 */
function variantColor(
  variant: ButtonVariant,
  colors: ButtonPalette,
): string {
  switch (variant) {
    case "primary":
      return colors.onBrandSurface;
    case "accent":
      return colors.accentInk;
    case "secondary":
      return colors.ink;
    default:
      return colors.brand;
  }
}

/**
 * The styles of the button.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
function createStyles(colors: ButtonPalette) {
  return StyleSheet.create({
    base: {
      alignItems: "center",
      justifyContent: "center",
      borderRadius: FeatureRadius.pill,
      borderWidth: 1,
    },
    sm: {
      minHeight: 44,
      paddingHorizontal: FeatureSpacing.lg,
    },
    md: {
      minHeight: 48,
      paddingHorizontal: FeatureSpacing.xl,
    },
    lg: {
      minHeight: 56,
      paddingHorizontal: FeatureSpacing.xl,
    },
    content: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: FeatureSpacing.sm,
    },
    label: {
      ...Typography.label,
      textAlign: "center",
    },
    primary: {
      backgroundColor: colors.brandSurface,
      borderColor: colors.brandSurface,
    },
    accent: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    secondary: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
    },
    ghost: {
      backgroundColor: "transparent",
      borderColor: "transparent",
    },
    disabled: {
      opacity: 0.5,
    },
    pressed: {
      opacity: 0.75,
    },
  });
}
