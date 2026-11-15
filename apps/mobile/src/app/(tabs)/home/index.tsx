import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AnimatedIcon } from "@/components/animated-icon";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { AuthButton } from "@/features/auth/components/auth-button";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { DashboardContent } from "@/features/dashboard/screens/dashboard-screen";
import { HOME_ACTIONS } from "@/features/navigation/home-actions";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The home screen of the signed-in area.
 *
 * The screen shows the dashboard, because the dashboard is the first thing a
 * user wants to see after they sign in.
 */
export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLocale();
  const { user } = useAuth();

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
        <ThemedView style={styles.heroSection}>
          <AnimatedIcon />
          <ThemedText type="title" style={styles.title}>
            {t("dashboard.title")}
          </ThemedText>
          {user?.displayName ? (
            <ThemedText type="subtitle" themeColor="textSecondary">
              {user.displayName}
            </ThemedText>
          ) : null}
          {user?.email ? (
            <ThemedText type="small" themeColor="textSecondary">
              {user.email}
            </ThemedText>
          ) : null}
        </ThemedView>

        <View style={styles.actionRow}>
          {HOME_ACTIONS.map((action) => (
            <AuthButton
              key={action.id}
              label={t(action.labelKey)}
              variant={action.variant}
              onPress={() => router.push(action.href)}
              testID={action.testID}
            />
          ))}
        </View>

        <DashboardContent />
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
    gap: Spacing.four,
  },
  heroSection: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  title: {
    textAlign: "center",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: Spacing.three,
  },
});
