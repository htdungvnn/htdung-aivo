import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The placeholder of a screen that is not implemented yet.
 *
 * A route of the tree always answers with something: a screen whose feature
 * is still being built explains what will live there. A link never leads to
 * a blank screen.
 */
export default function NavigationPlaceholder() {
  const insets = useSafeAreaInsets();
  const { t } = useLocale();

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.four,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.three,
          },
        ]}
      >
        <ThemedText type="title">{t("navigation.placeholder.title")}</ThemedText>
        <ThemedText type="subtitle" themeColor="textSecondary">
          {t("navigation.placeholder.body", {
            destination: t("navigation.home"),
          })}
        </ThemedText>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    gap: Spacing.three,
  },
});