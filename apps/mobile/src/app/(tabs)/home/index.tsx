import { ScrollView, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { paletteFor } from "@aivo/theme";

import { ScreenHeader } from "@/components/screen-header";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { DashboardContent } from "@/features/dashboard/screens/dashboard-screen";
import { FinishSetupPrompt } from "@/features/onboarding/components/finish-setup-prompt";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/** The two views of the Home page. */
type HomeView = "today" | "history";

/**
 * The home screen of the signed-in area.
 *
 * The page holds two views side by side: "Hôm nay", what the user does
 * today (the missions, the rings of the day, the score and the brief), and
 * "Lịch sử theo tuần", the history of the period (the goal, the charts and
 * the insights, with a way into the weekly reports).
 *
 * The view lives in the URL (`/home?view=history`), so a link can open the
 * history directly.
 */
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const params = useLocalSearchParams<{ view?: string }>();
  const view: HomeView = params.view === "history" ? "history" : "today";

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
      <SegmentedTabs
        onChange={(next) => router.setParams({ view: next })}
        tabs={[
          { id: "today", label: t("common.today") },
          { id: "history", label: t("dashboard.view.history") },
        ]}
        testID="home-view"
        value={view}
      />

      <ScreenHeader canGoBack={false} title={t("dashboard.title")} />

      {view === "today" ? <FinishSetupPrompt testID="home-finish-setup" /> : null}

      <DashboardContent view={view} />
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
