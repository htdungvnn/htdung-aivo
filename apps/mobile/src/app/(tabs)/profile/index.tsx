import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The Profile destination.
 *
 * The Profile answers the question "how is AIVO configured for me?". The
 * sections of the profile are collected here as the features are built; the
 * settings are already working.
 */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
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
        <ThemedText type="title">{t("navigation.profile")}</ThemedText>
        <ThemedText type="subtitle" themeColor="textSecondary">
          {t("navigation.question.profile")}
        </ThemedText>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/profile/subscription")}
          style={styles.row}
          testID="profile-subscription-link"
        >
          <Text style={styles.rowLabel}>{t("subscription.title")}</Text>
          <Text style={styles.rowChevron}>→</Text>
        </Pressable>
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
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 56,
    gap: 12,
  },
  rowLabel: {
    fontSize: 17,
    fontWeight: "600",
  },
  rowChevron: {
    fontSize: 17,
  },
});