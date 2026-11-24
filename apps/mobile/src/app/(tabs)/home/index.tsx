import { ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FocusFade } from "@/components/motion";
import { PageTabsHeader, TABBED_CONTENT_TOP } from "@/components/page-tabs-header";
import { UserInfoButton } from "@/components/user-info-button";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { DashboardContent } from "@/features/dashboard/screens/dashboard-screen";
import { FinishSetupPrompt } from "@/features/onboarding/components/finish-setup-prompt";
import { useLocale } from "@/features/settings/locale-provider";
import { useHomeColors } from "@/features/dashboard/home/theme";

/** The two views of the Home page. */
type HomeView = "today" | "history";

/**
 * The home screen of the signed-in area.
 *
 * The page holds two views side by side: "Hôm nay", what the user does
 * today (the rings, the missions, the nutrition, the workout of the day and
 * the co-pilot of AIVO), and "Lịch sử theo tuần", the history of the period
 * (the progress of the week, the training, the nutrition, the insights and
 * the weekly report).
 *
 * The page carries its own deep forest field, the same direction as the
 * landing page, so the first screen of the app keeps the character of the
 * brand. Only the Home carries it: the other destinations keep the palette
 * of the product.
 *
 * The view lives in the URL (`/home?view=history`), so a link can open the
 * history directly.
 */
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const colors = useHomeColors();
  const params = useLocalSearchParams<{ view?: string }>();
  const view: HomeView = params.view === "history" ? "history" : "today";

  return (
    // The canvas is painted on the page, so the screen never shows the black
    // of the window below a short dashboard or a bounce.
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      {/* Fixed at the top: the tabs never scroll away. */}
      <PageTabsHeader
        background={colors.canvas}
        onChange={(next) => router.setParams({ view: next })}
        palette={{
          track: colors.surfaceLow,
          pill: colors.brandSurface,
          selected: colors.onBrand,
          muted: colors.muted,
        }}
        tabs={[
          { id: "today", label: t("common.today") },
          { id: "history", label: t("dashboard.view.history") },
        ]}
        testID="home-view"
        trailing={<UserInfoButton />}
        value={view}
      />

      {/* The tabs stay still; the page below them fades in on focus. */}
      <FocusFade>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: TABBED_CONTENT_TOP,
              paddingBottom: insets.bottom + BottomTabInset + Spacing.three,
            },
          ]}
        >
          {view === "today" ? <FinishSetupPrompt testID="home-finish-setup" /> : null}

          {/*
            The dashboard fades its own view in when the tab changes: keying
            it here would mount it again, read the server again and lose the
            period the user chose.
          */}
          <DashboardContent view={view} />
        </ScrollView>
      </FocusFade>
    </View>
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
