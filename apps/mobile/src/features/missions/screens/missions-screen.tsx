import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { paletteFor } from "@aivo/theme";

import { Button } from "@/components/button";
import { ScreenHeader } from "@/components/screen-header";
import { BottomTabInset } from "@/constants/theme";
import { FeatureSpacing } from "@/constants/feature-scale";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { MissionsWidget } from "../components/missions-widget";
import { StreakCard } from "../components/streak-card";

/**
 * The daily missions of the user.
 *
 * The screen answers "what is left today?": the missions of the day and the
 * streak they protect. The calendar of the streak is one tap below.
 *
 * The screen only composes the widgets of the feature, so the missions read
 * the same here as on the dashboard. Every number comes from the server.
 */
export function MissionsScreen({ eyebrowKey }: { eyebrowKey: "navigation.plan" | "navigation.home" }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + FeatureSpacing.lg,
          paddingBottom: insets.bottom + BottomTabInset + FeatureSpacing.xl,
        },
      ]}
      style={{ backgroundColor: colors.canvas }}
      testID="missions-screen"
    >
      <ScreenHeader eyebrow={t(eyebrowKey)} title={t("missions.title")} />

      <MissionsWidget />

      <StreakCard />

      <Button
        label={t("missions.calendar.title")}
        // The Home has its own streak screen, so the calendar opens in the
        // tab the missions were opened from. The Plan has none: it switches
        // to the streak of the Progress, where the streak lives.
        onPress={() =>
          eyebrowKey === "navigation.home"
            ? router.push("/home/streak")
            : router.navigate("/progress/streak")
        }
        testID="missions-open-streak"
        variant="secondary"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: FeatureSpacing.lg,
    gap: FeatureSpacing.lg,
  },
});
