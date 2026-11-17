import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { paletteFor } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The placeholder of a screen that is not implemented yet.
 *
 * A route of the tree always answers with something: a screen whose feature
 * is still being built explains what will live there. A link never leads to
 * a blank screen, and the screen always has a way back.
 */
export default function NavigationPlaceholder() {
  const insets = useSafeAreaInsets();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + Spacing.four,
          paddingBottom: insets.bottom + BottomTabInset + Spacing.three,
        },
      ]}
      style={{ flex: 1, backgroundColor: colors.canvas }}
    >
      <ScreenHeader title={t("navigation.placeholder.title")} />

      <AivoText style={[styles.body, { color: colors.muted }]}>
        {t("navigation.placeholder.body", {
          destination: t("navigation.home"),
        })}
      </AivoText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    gap: Spacing.three,
  },
  body: {
    ...Typography.body,
  },
});
