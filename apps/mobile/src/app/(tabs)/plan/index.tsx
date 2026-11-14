import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The Plan destination.
 *
 * The Plan answers the question "what should I do?". The sections of the day
 * are collected here as the features are built; the nutrition section is
 * already working.
 */
export default function PlanScreen() {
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
        <ThemedText type="title">{t("navigation.plan")}</ThemedText>
        <ThemedText type="subtitle" themeColor="textSecondary">
          {t("navigation.question.plan")}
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
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    gap: Spacing.three,
  },
});