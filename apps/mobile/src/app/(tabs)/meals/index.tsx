import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { ScreenHeader } from "@/components/screen-header";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { MealRecommendationPanel } from "@/features/nutrition/components/meal-recommendation-panel";
import { FinishSetupPrompt } from "@/features/onboarding/components/finish-setup-prompt";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The Meals destination.
 *
 * The destination answers the question "what should I eat today?". It opens
 * on the AI menu: the user gives a budget and a preparation time, and the
 * server answers the dishes that fit those constraints and the goals of the
 * user, and the menu that matches the goal.
 *
 * The plan the user already built lives one tap below: the plan of the week,
 * the meals the user swapped and the meals the user completed.
 */
export default function MealsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.four,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.three,
          },
        ]}
      >
        <ScreenHeader
          canGoBack={false}
          description={t("nutrition.aiMenu.subtitle")}
          eyebrow={t("navigation.meals")}
          title={t("nutrition.aiMenu.title")}
        />

        <FinishSetupPrompt testID="meals-finish-setup" />

        <MealRecommendationPanel />

        {/*
          The plan of the user: the meals of the week, the swaps and the
          meals that were eaten.
        */}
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
      </ScrollView>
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
