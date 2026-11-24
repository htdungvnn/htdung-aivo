import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useSettingsColors } from "@/features/settings/settings-theme";

/**
 * A row of the settings.
 *
 * The row is the atom of a list of settings: an icon in a tinted square, the
 * name of the setting, and the state of the setting on the right. The state
 * is a short value, a badge or nothing at all.
 *
 * The row never draws the line that separates it from the next one: the
 * hairline belongs to the card, so the last row of a card never carries a
 * line that ends in nothing.
 */
export type SettingsRowProps = {
  /** The icon of the row. */
  icon?: keyof typeof Ionicons.glyphMap;
  /** The name of the setting. */
  label: string;
  /**
   * The state of the setting, on the right of the row.
   *
   * A short value, such as the language of the app. It is never the whole
   * state of a complex setting: the row opens the screen that carries it.
   */
  value?: string;
  /**
   * A badge next to the value.
   *
   * It names the state of the setting in one word, such as the tier of the
   * subscription.
   */
  badge?: string;
  /** The name of the action of the row. */
  onPress?: () => void;
  /** The color of the name of the row. */
  tone?: "default" | "danger";
  testID?: string;
};

export function SettingsRow({
  badge,
  icon,
  label,
  onPress,
  testID,
  tone = "default",
  value,
}: SettingsRowProps) {
  const colors = useSettingsColors();
  const isDanger = tone === "danger";

  const body = (
    <>
      {icon ? (
        <View
          style={[
            styles.icon,
            {
              backgroundColor: isDanger
                ? "rgba(255, 107, 107, 0.12)"
                : colors.badge,
              borderColor: isDanger
                ? "rgba(255, 107, 107, 0.24)"
                : colors.hairline,
            },
          ]}
        >
          <Ionicons
            color={isDanger ? colors.danger : colors.brand}
            name={icon}
            size={18}
          />
        </View>
      ) : null}

      <AivoText
        style={[
          styles.label,
          { color: isDanger ? colors.danger : colors.ink },
        ]}
      >
        {label}
      </AivoText>

      {badge ? (
        <View style={[styles.badge, { backgroundColor: colors.badge }]}>
          <AivoText style={[styles.badgeText, { color: colors.badgeInk }]}>
            {badge}
          </AivoText>
        </View>
      ) : null}

      {value ? (
        <AivoText style={[styles.value, { color: colors.muted }]}>
          {value}
        </AivoText>
      ) : null}

      <Ionicons color={colors.muted} name="chevron-forward" size={16} />
    </>
  );

  if (!onPress) {
    return (
      <View style={[styles.row, styles.rowBorder, { borderColor: colors.hairline }]} testID={testID}>
        {body}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        styles.rowBorder,
        { borderColor: colors.hairline },
        pressed ? styles.pressed : null,
      ]}
      testID={testID}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.md,
    minHeight: 60,
    paddingVertical: FeatureSpacing.sm,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: FeatureRadius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    ...Typography.label,
    fontSize: 15,
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: FeatureSpacing.sm,
    paddingVertical: 2,
    borderRadius: FeatureRadius.pill,
  },
  badgeText: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: "700",
  },
  value: {
    ...Typography.caption,
    marginLeft: "auto",
  },
  pressed: {
    opacity: 0.6,
  },
});
