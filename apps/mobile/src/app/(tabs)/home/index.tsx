import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { useScreenLayout } from "@/hooks/use-screen-layout";
import { DashboardContent } from "@/features/dashboard/screens/dashboard-screen";
import { HOME_ACTIONS } from "@/features/navigation/home-actions";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The home screen of the signed-in area.
 *
 * The screen shows the health of the user: the charts of the body, of the
 * activity, of the workouts and of the nutrition.
 *
 * The screen opens with the quick actions and the dashboard. The mark and
 * the greeting of the user live in the tab bar and in the profile, so the
 * home screen carries only the numbers of the health.
 */
export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const layout = useScreenLayout();
  const { t } = useLocale();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + Spacing.four,
          paddingBottom: insets.bottom + BottomTabInset + Spacing.three,
        },
      ]}
      style={styles.container}
    >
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
