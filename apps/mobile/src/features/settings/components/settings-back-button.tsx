import { Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { FeatureRadius } from "@/constants/feature-scale";
import { useSettingsColors } from "@/features/settings/settings-theme";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The back affordance of a page of the settings.
 *
 * The affordance is a rounded square, so it matches the tiles of the cards
 * of the settings. It is one component, so every page of the settings opens
 * the same way.
 */
export function SettingsBackButton({ testID }: { testID?: string }) {
  const router = useRouter();
  const colors = useSettingsColors();
  const { t } = useLocale();

  return (
    <Pressable
      accessibilityLabel={t("navigation.back")}
      accessibilityRole="button"
      hitSlop={8}
      onPress={() => router.back()}
      style={({ pressed }) => [
        styles.root,
        {
          backgroundColor: colors.card,
          borderColor: colors.hairline,
        },
        pressed ? styles.pressed : null,
      ]}
      testID={testID}
    >
      <Ionicons color={colors.brand} name="chevron-back" size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    width: 40,
    height: 40,
    borderRadius: FeatureRadius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.7,
  },
});
