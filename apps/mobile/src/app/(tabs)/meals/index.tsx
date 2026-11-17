import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { FocusFade } from "@/components/motion";
import { ScreenHeader } from "@/components/screen-header";
import { PageTabsHeader, TABBED_CONTENT_TOP } from "@/components/page-tabs-header";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { MealRecommendationPanel } from "@/features/nutrition/components/meal-recommendation-panel";
import { FinishSetupPrompt } from "@/features/onboarding/components/finish-setup-prompt";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/** The two tabs of the Meals page. */
type MealsView = "setup" | "today";

/**
 * The Meals destination.
 *
 * The destination answers the question "what should I eat today?". The page
 * holds two tabs side by side:
 *
 * - "Thiết lập bữa ăn": the budget, the preparation time and the meal, the
 *   menu of the day that matches the goal, and the plan of the week;
 * - "Bữa ăn hôm nay": the dishes the server recommends for that setup.
 *
 * The page opens on the dishes of today, so the answer is the first thing
 * the user sees. The tab lives in the URL (`/meals?view=setup`).
 */
export default function MealsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const params = useLocalSearchParams<{ view?: string }>();
  const view: MealsView = params.view === "setup" ? "setup" : "today";

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      {/* Fixed at the top: the tabs never scroll away. */}
      <PageTabsHeader
        onChange={(next) => router.setParams({ view: next })}
        tabs={[
          { id: "setup", label: t("nutrition.aiMenu.setupTab") },
          { id: "today", label: t("nutrition.aiMenu.todayTab") },
        ]}
        testID="meals-view"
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

        <ScreenHeader
          canGoBack={false}
          description={t("nutrition.aiMenu.subtitle")}
          title={t(view === "setup" ? "nutrition.aiMenu.setupTab" : "nutrition.aiMenu.todayTab")}
        />

        <FinishSetupPrompt testID="meals-finish-setup" />

        <MealRecommendationPanel view={view} />

        {/*
          The plan of the user: the meals of the week, the swaps and the
          meals that were eaten. Building it is part of the setup.
        */}
        {view === "setup" ? (
          <View style={styles.planLink}>
            <AivoText style={[styles.planHint, { color: colors.muted }]}>
              {t("nutrition.buildPlanHint")}
            </AivoText>

            <Button
              label={t("nutrition.mealPlan")}
              onPress={() => router.push("/meals/plan")}
              testID="meals-open-plan"
              variant="secondary"
            />
          </View>
        ) : null}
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
  planLink: {
    gap: Spacing.three,
  },
  planHint: {
    ...Typography.small,
  },
});
