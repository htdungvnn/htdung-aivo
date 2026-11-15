import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The header of a screen.
 *
 * The header owns the back affordance, so a screen that is pushed on the
 * stack of a destination always has a way out. The layouts of the signed-in
 * area hide the native header, because the native header cannot carry the
 * eyebrow of AIVO and cannot carry the accent of the brand.
 *
 * The copy comes from the caller, so the header never carries a sentence of
 * the interface.
 */
export type ScreenHeaderProps = {
  /** The title of the screen. */
  title: string;
  /** The short label above the title. */
  eyebrow?: string;
  /** The sentence under the title. */
  description?: string;
  /** Hides the back affordance, on the screen that opens a destination. */
  canGoBack?: boolean;
  testID?: string;
};

export function ScreenHeader({
  title,
  eyebrow,
  description,
  canGoBack = true,
  testID,
}: ScreenHeaderProps) {
  const router = useRouter();
  const { mode } = useThemeMode();
  const { t } = useLocale();
  const colors = paletteFor(mode);

  return (
    <View style={styles.container} testID={testID}>
      {canGoBack ? (
        <Pressable
          accessibilityLabel={t("navigation.back")}
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => router.back()}
          style={styles.back}
          testID={testID ? `${testID}-back` : undefined}
        >
          <Ionicons color={colors.ink} name="chevron-back" size={24} />
        </Pressable>
      ) : null}

      <View style={styles.titles}>
        {eyebrow ? (
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {eyebrow}
          </AivoText>
        ) : null}

        <AivoText style={[styles.title, { color: colors.ink }]}>{title}</AivoText>

        {description ? (
          <AivoText style={[styles.description, { color: colors.muted }]}>
            {description}
          </AivoText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: FeatureSpacing.md,
  },
  back: {
    minWidth: 44,
    minHeight: 44,
    marginLeft: -10,
    alignItems: "center",
    justifyContent: "center",
  },
  titles: {
    flex: 1,
    gap: FeatureSpacing.xs,
  },
  eyebrow: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
  },
  title: {
    ...Typography.title,
  },
  description: {
    ...Typography.small,
  },
});
