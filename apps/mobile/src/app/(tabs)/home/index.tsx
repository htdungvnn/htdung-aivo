import { useRouter } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AnimatedIcon } from "@/components/animated-icon";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { AuthButton } from "@/features/auth/components/auth-button";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { DashboardContent } from "@/features/dashboard/screens/dashboard-screen";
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
  const { user, logout } = useAuth();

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

        <DashboardContent />

        <AuthButton
          label={t("mobile.settings")}
          variant="secondary"
          onPress={() => router.push("/profile")}
          testID="home-settings"
        />

        <AuthButton
          label={t("mobile.coach.title")}
          variant="primary"
          onPress={() => router.push("/coach")}
          testID="home-coach"
        />

        <AuthButton
          label={t("mobile.analysis.open")}
          variant="secondary"
          onPress={() => router.push("/progress")}
          testID="home-analysis"
        />

        <AuthButton
          label={t("auth.signOut")}
          variant="secondary"
          onPress={() => void logout()}
          testID="home-sign-out"
        />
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
});
