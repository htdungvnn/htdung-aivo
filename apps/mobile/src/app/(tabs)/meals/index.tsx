import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";

import { AivoText } from "@/components/aivo-text";
import { Button, type ButtonPalette } from "@/components/button";
import { FocusFade } from "@/components/motion";
import { PageTabsHeader, TABBED_CONTENT_TOP } from "@/components/page-tabs-header";
import { UserInfoButton } from "@/components/user-info-button";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { Typography } from "@/constants/typography";
import { MealRecommendationPanel } from "@/features/nutrition/components/meal-recommendation-panel";
import { FinishSetupPrompt } from "@/features/onboarding/components/finish-setup-prompt";
import { useLocale } from "@/features/settings/locale-provider";

import { MealsSpacing } from "@/features/nutrition/meals/scale";
import {
  useMealsColors,
  type MealsColorRoles,
} from "@/features/nutrition/meals/theme";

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
 *
 * The page carries the deep forest field of the app, the same direction as
 * the Home page and the Plan page, so the three destinations read as one
 * product.
 */
export default function MealsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const colors = useMealsColors();
  const params = useLocalSearchParams<{ view?: string }>();
  const view: MealsView = params.view === "setup" ? "setup" : "today";

  return (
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
          { id: "setup", label: t("nutrition.aiMenu.setupTab") },
          { id: "today", label: t("nutrition.aiMenu.todayTab") },
        ]}
        testID="meals-view"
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
          <AivoText style={[styles.title, { color: colors.ink }]}>
            {view === "setup"
              ? t("nutrition.aiMenu.setupTab")
              : t("nutrition.aiMenu.todayTab")}
          </AivoText>

          <AivoText style={[styles.subtitle, { color: colors.muted }]}>
            {t("nutrition.aiMenu.subtitle")}
          </AivoText>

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
                palette={buttonPalette(colors)}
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

/**
 * The colors of the button of the plan.
 *
 * The page lives inside the forest field of the app, so the button wears the
 * colors of that field and never the loud block of the theme of the app.
 */
function buttonPalette(colors: MealsColorRoles): ButtonPalette {
  return {
    onBrandSurface: colors.onBrand,
    brandSurface: colors.brandSurface,
    accent: colors.brandSurface,
    accentInk: colors.onBrand,
    ink: colors.ink,
    brand: colors.brand,
    surface: colors.surface,
    line: colors.line,
  };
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
    gap: MealsSpacing.lg,
  },
  title: {
    ...Typography.title,
  },
  subtitle: {
    ...Typography.small,
  },
  planLink: {
    gap: MealsSpacing.md,
  },
  planHint: {
    ...Typography.small,
  },
});
