import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AnimatedIcon } from "@/components/animated-icon";
import { Button } from "@/components/button";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { useScreenLayout } from "@/hooks/use-screen-layout";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { DashboardContent } from "@/features/dashboard/screens/dashboard-screen";
import { HOME_ACTIONS } from "@/features/navigation/home-actions";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The home screen of the signed-in area.
 *
 * The screen shows the dashboard, because the dashboard is the first thing a
 * user wants to see after they sign in.
 *
 * The screen opens with the mark and the greeting of the user. The title of
 * the dashboard belongs to the dashboard, so the home screen never repeats
 * it: the user reads it once, above the numbers it names.
 */
export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const layout = useScreenLayout();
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

          {user?.displayName ? (
            <ThemedText type="heading" style={styles.greeting}>
              {user.displayName}
            </ThemedText>
          ) : null}

          {user?.email ? (
            <ThemedText type="small" themeColor="textSecondary">
              {user.email}
            </ThemedText>
          ) : null}
        </ThemedView>

        <View
          style={[
            styles.actionRow,
            layout.canPairActions ? null : styles.actionRowStacked,
          ]}
        >
          {HOME_ACTIONS.map((action) => (
            <Button
              key={action.id}
              label={t(action.labelKey)}
              onPress={() => router.push(action.href)}
              style={layout.canPairActions ? null : styles.actionButton}
              testID={action.testID}
              variant={action.variant === "primary" ? "primary" : "secondary"}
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
    gap: Spacing.two,
  },
  greeting: {
    textAlign: "center",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: Spacing.three,
  },
  actionRowStacked: {
    flexDirection: "column",
    alignItems: "stretch",
  },
  actionButton: {
    width: "100%",
  },
});
