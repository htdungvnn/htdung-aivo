import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { paletteFor } from "@aivo/theme";

import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { DashboardContent } from "@/features/dashboard/screens/dashboard-screen";
import { FinishSetupPrompt } from "@/features/onboarding/components/finish-setup-prompt";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The home screen of the signed-in area.
 *
 * The screen shows the health of the user: the charts of the body, of the
 * activity, of the workouts and of the nutrition.
 *
 * The screen opens on the dashboard. The coach is a tab of the bar and the
 * settings live in the profile, so the home screen carries no launcher of
 * its own: the two buttons it used to open with were removed.
 */
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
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
      // The canvas is painted on the scroll view, so the screen never shows
      // the black of the window below a short dashboard or a bounce.
      style={[styles.container, { backgroundColor: colors.canvas }]}
    >
      <FinishSetupPrompt testID="home-finish-setup" />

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
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    gap: Spacing.four,
  },
});
