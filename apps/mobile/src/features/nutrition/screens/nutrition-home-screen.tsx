import { useMemo } from "react";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatNumber } from "@aivo/i18n";
import { emptyDiaryNotice, mealTypeLabels } from "@aivo/nutrition-content";

import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";

import { useNutritionDiary } from "../hooks/use-nutrition-diary";
import {
  NutritionBar,
  NutritionError,
  NutritionLabel,
  NutritionLead,
  NutritionTitle,
} from "../components/typography";
import {
  MIN_TOUCH_TARGET,
  useNutritionColors,
} from "../theme";
import {
  NutritionRadius,
  NutritionSpacing,
} from "../scale";

/**
 * The nutrition home screen of the mobile app.
 *
 * It shows the progress of the day, the scan action and the diary of the day.
 * Every number comes from the server.
 */
export function NutritionHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { locale, t } = useLocale();
  const { loadState, today, meals, errorMessage, removeMeal } =
    useNutritionDiary();

  if (loadState === "loading") {
    return (
      <View
        style={[styles.screen, styles.centered, { paddingTop: insets.top }]}
      >
        <AivoText style={styles.mutedText}>{t("nutrition.loading")}</AivoText>
      </View>
    );
  }

  if (loadState === "error") {
    return (
      <View
        style={[styles.screen, styles.centered, { paddingTop: insets.top }]}
      >
        <NutritionTitle>{t("nutrition.loadFailed")}</NutritionTitle>
        <NutritionLead>
          {errorMessage ?? t("common.somethingWentWrong")}
        </NutritionLead>
      </View>
    );
  }

  const consumed = today?.consumed;
  const target = today?.target;
  const mealTypes = mealTypeLabels(locale);

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + NutritionSpacing.xl,
          paddingBottom: insets.bottom + NutritionSpacing.xxl,
        },
      ]}
      style={styles.screen}
    >
      <NutritionTitle>{t("nutrition.title")}</NutritionTitle>

      <View style={styles.card}>
        <NutritionLabel>{t("common.today").toUpperCase()}</NutritionLabel>

        {target ? (
          <>
            <View style={styles.calorieRow}>
              <AivoText style={styles.calorieValue}>
                {formatNumber(locale, consumed?.calories ?? 0)}
              </AivoText>
              <AivoText style={styles.calorieTarget}>
                {" "}
                / {formatNumber(locale, target.calories)} kcal
              </AivoText>
            </View>

            <View style={styles.bars}>
              <NutritionBar
                current={consumed?.protein ?? 0}
                label={t("nutrition.macroProtein")}
                target={target.proteinGrams}
                unit="g"
              />
              <NutritionBar
                current={consumed?.carbohydrates ?? 0}
                label={t("nutrition.macroCarbs")}
                target={target.carbohydrateGrams}
                unit="g"
              />
              <NutritionBar
                current={consumed?.fat ?? 0}
                label={t("nutrition.macroFat")}
                target={target.fatGrams}
                unit="g"
              />
            </View>
          </>
        ) : (
          <NutritionLead>{t("nutrition.noTargetYet")}</NutritionLead>
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/plan/nutrition/scan")}
        style={({ pressed }) => [styles.scanButton, pressed && styles.pressed]}
        testID="nutrition-scan-cta"
      >
        <AivoText style={styles.scanButtonText}>
          📷 {t("nutrition.scanMyFood")}
        </AivoText>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/plan/nutrition/recommendations")}
        style={({ pressed }) => [
          styles.secondaryButton,
          pressed && styles.pressed,
        ]}
        testID="nutrition-recommendations-cta"
      >
        <AivoText style={styles.secondaryButtonText}>
          {t("nutrition.whatShouldIEat")}
        </AivoText>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/plan/nutrition/meal-plan")}
        style={({ pressed }) => [
          styles.secondaryButton,
          pressed && styles.pressed,
        ]}
        testID="nutrition-meal-plan-cta"
      >
        <AivoText style={styles.secondaryButtonText}>{t("nutrition.mealPlan")}</AivoText>
      </Pressable>

      <View style={styles.section}>
        <NutritionLabel>{t("nutrition.todaysMeals")}</NutritionLabel>

        {meals.length === 0 ? (
          <NutritionLead>{emptyDiaryNotice(locale)}</NutritionLead>
        ) : (
          meals.map((meal) => (
            <View
              key={meal.id}
              style={styles.mealRow}
              testID="nutrition-meal-row"
            >
              <View style={styles.mealText}>
                <AivoText style={styles.mealSlot}>{mealTypes[meal.type]}</AivoText>
                <AivoText style={styles.mealName}>
                  {meal.foods.map((food) => food.name).join(", ") ||
                    t("nutrition.loggedMeal")}
                </AivoText>
                <AivoText style={styles.mealMeta}>
                  {t("nutrition.kcalAndProtein", {
                    calories: formatNumber(locale, meal.nutrition.calories),
                    protein: formatNumber(locale, meal.nutrition.protein),
                  })}
                </AivoText>
              </View>
              <Pressable
                accessibilityLabel={t("a11y.removeMeal", {
                  meal: mealTypes[meal.type],
                })}
                accessibilityRole="button"
                onPress={() => void removeMeal(meal.id)}
                style={styles.removeButton}
              >
                <AivoText style={styles.removeButtonText}>{t("common.remove")}</AivoText>
              </Pressable>
            </View>
          ))
        )}
      </View>

      {errorMessage ? <NutritionError>{errorMessage}</NutritionError> : null}
    </ScrollView>
  );
}

/**
 * The styles of the nutrition home screen.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
function useStyles() {
  const colors = useNutritionColors();

  return useMemo(
    () =>
      StyleSheet.create({
        screen: {
          flex: 1,
          backgroundColor: colors.canvas,
        },
        centered: {
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.xl,
        },
        content: {
          paddingHorizontal: NutritionSpacing.lg,
          gap: NutritionSpacing.lg,
        },
        mutedText: {
          color: colors.muted,
          fontSize: 14,
        },
        card: {
          backgroundColor: colors.surface,
          borderRadius: NutritionRadius.xl,
          padding: NutritionSpacing.xl,
          gap: NutritionSpacing.md,
        },
        calorieRow: {
          flexDirection: "row",
          alignItems: "baseline",
          flexWrap: "wrap",
        },
        calorieValue: {
          color: colors.ink,
          fontSize: 40,
          fontWeight: "800",
          letterSpacing: -1.4,
        },
        calorieTarget: {
          color: colors.muted,
          fontSize: 16,
          fontWeight: "700",
        },
        bars: {
          gap: NutritionSpacing.md,
          marginTop: NutritionSpacing.sm,
        },
        scanButton: {
          backgroundColor: colors.accent,
          borderRadius: NutritionRadius.pill,
          minHeight: MIN_TOUCH_TARGET + 8,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.xl,
        },
        scanButtonText: {
          color: colors.accentInk,
          fontSize: 16,
          fontWeight: "700",
        },
        secondaryButton: {
          backgroundColor: colors.surface,
          borderRadius: NutritionRadius.pill,
          borderWidth: 1,
          borderColor: colors.line,
          minHeight: MIN_TOUCH_TARGET,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.xl,
        },
        secondaryButtonText: {
          color: colors.brand,
          fontSize: 15,
          fontWeight: "700",
        },
        pressed: {
          opacity: 0.7,
        },
        section: {
          gap: NutritionSpacing.md,
        },
        mealRow: {
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: NutritionSpacing.md,
          backgroundColor: colors.surface,
          borderRadius: NutritionRadius.lg,
          padding: NutritionSpacing.lg,
        },
        mealText: {
          flex: 1,
          gap: 2,
        },
        mealSlot: {
          color: colors.brand,
          fontSize: 11,
          fontWeight: "700",
          letterSpacing: 0.6,
          opacity: 0.7,
        },
        mealName: {
          color: colors.ink,
          fontSize: 16,
          fontWeight: "700",
        },
        mealMeta: {
          color: colors.muted,
          fontSize: 13,
        },
        removeButton: {
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.md,
        },
        removeButtonText: {
          color: colors.muted,
          fontSize: 13,
          fontWeight: "600",
        },
      }),
    [colors],
  );
}
