import { Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { FeatureRadius } from "@/constants/feature-scale";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";
import { paletteFor } from "@aivo/theme";

/**
 * The button of the information of the user.
 *
 * The button sits at the top right of the pages that carry a row of tabs, and
 * it opens the page that holds everything about the body and the health of
 * the user. The pages that carry a row of tabs all start with the same
 * affordance, so the user finds the information of their body in the same
 * place on every page.
 *
 * The button never opens the settings of the app: the theme, the language and
 * the voice of the coach live in the tab of the settings, and the two never
 * mix.
 */
export function UserInfoButton({
  size = 36,
  testID = "user-info-button",
}: {
  /** The size of the button, in points. */
  size?: number;
  testID?: string;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <Pressable
      accessibilityLabel={t("userInfo.title")}
      accessibilityRole="button"
      hitSlop={8}
      onPress={() => router.push("/user-info")}
      style={({ pressed }) => [
        styles.root,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size / 2),
          backgroundColor: colors.surfaceAlt,
          borderColor: colors.line,
        },
        pressed ? styles.pressed : null,
      ]}
      testID={testID}
    >
      <Ionicons color={colors.brand} name="person" size={size * 0.5} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    overflow: "hidden",
    borderRadius: FeatureRadius.pill,
  },
  pressed: {
    opacity: 0.7,
  },
});
