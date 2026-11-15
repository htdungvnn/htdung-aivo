import { Pressable, ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { AivoText } from "@/components/aivo-text";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { PROFILE_ROWS } from "@/features/navigation/home-actions";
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
  const { logout } = useAuth();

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

        {PROFILE_ROWS.map((row) => (
          <Pressable
            accessibilityRole="button"
            key={row.id}
            onPress={() => {
              if (row.href) {
                router.push(row.href);
              } else {
                void logout();
              }
            }}
            style={styles.row}
            testID={row.testID}
          >
            <AivoText
              style={[
                styles.rowLabel,
                row.id === "sign-out" ? styles.dangerLabel : null,
              ]}
            >
              {t(row.labelKey)}
            </AivoText>
            {row.href ? <AivoText style={styles.rowChevron}>→</AivoText> : null}
          </Pressable>
        ))}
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
  dangerLabel: {
    color: "#F08A8A",
  },
});