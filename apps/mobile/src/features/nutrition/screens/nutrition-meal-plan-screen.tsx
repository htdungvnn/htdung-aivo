import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatNumber } from "@aivo/i18n";
import type { MealPlan, MealType } from "@aivo/types";
import { mealTypeLabels } from "@aivo/nutrition-content";

import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { Paywall } from "@/components/paywall";
import { useLocale } from "@/features/settings/locale-provider";
import { useFailureMessage } from "@/features/settings/use-failure-message";
import { usePaywall } from "@/features/billing/hooks/use-paywall";

import { useAuth } from "../../auth/hooks/use-auth";
import {
  completePlannedMeal,
  createMealPlan,
  listMealPlans,
  replacePlannedMeal,
} from "../api";
import {
  NutritionError,
  NutritionLabel,
} from "../components/typography";
import {
  MIN_TOUCH_TARGET,
  useNutritionColors,
} from "../theme";
import {
  NutritionRadius,
  NutritionSpacing,
} from "../scale";

const MEAL_SLOTS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

/**
 * The meal plan screen of the mobile app.
 *
 * The plan is built by the server from the curated library and the constraints
 * of the user. The screen only collects the constraints and shows the result.
 */
export function NutritionMealPlanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { locale, t } = useLocale();
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();

  const [period, setPeriod] = useState<"DAY" | "WEEK">("WEEK");
  const [meals, setMeals] = useState<MealType[]>([
    "BREAKFAST",
    "LUNCH",
    "DINNER",
  ]);
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [isBuilding, setIsBuilding] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const paywall = usePaywall();

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();
      if (!token) {
        return;
      }

      try {
        const plans = await listMealPlans(token);
        if (active && plans.length > 0) {
          setPlan(plans[0]!);
        }
      } catch {
        // A failed lookup must not block the user from building a new plan.
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken]);

  const toggleMeal = useCallback((mealType: MealType) => {
    setMeals((current) =>
      current.includes(mealType)
        ? current.filter((entry) => entry !== mealType)
        : [...current, mealType],
    );
  }, []);

  const build = useCallback(async () => {
    setIsBuilding(true);
    setErrorMessage(null);

    const token = await getToken();
    if (!token) {
      setIsBuilding(false);
      return;
    }

    try {
      const created = await createMealPlan(token, { period, meals });
      setPlan(created);
    } catch (caught) {
      if (paywall.read(caught) !== null) {
        return;
      }

      setErrorMessage(failureMessage(caught, "nutrition.unableToBuild"));
    } finally {
      setIsBuilding(false);
    }
  }, [meals, period, getToken, failureMessage, paywall]);

  const replace = useCallback(
    async (mealId: string) => {
      const token = await getToken();
      if (!token || !plan) {
        return;
      }

      setIsBusy(true);
      setErrorMessage(null);

      try {
        const updated = await replacePlannedMeal(
          token,
          plan.id,
          mealId,
          "SOMETHING_ELSE",
        );
        setPlan(updated);
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "nutrition.unableToSwap"));
      } finally {
        setIsBusy(false);
      }
    },
    [getToken, plan, failureMessage],
  );

  const complete = useCallback(
    async (mealId: string) => {
      const token = await getToken();
      if (!token || !plan) {
        return;
      }

      setIsBusy(true);
      setErrorMessage(null);

      try {
        const updated = await completePlannedMeal(token, plan.id, mealId);
        setPlan(updated);
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "nutrition.unableToMark"));
      } finally {
        setIsBusy(false);
      }
    },
    [getToken, plan, failureMessage],
  );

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
      {/*
        A pushed screen always has a way back. The eyebrow names the
        nutrition, because the plan opens from the Plan and from the Meals.
      */}
      <ScreenHeader eyebrow={t("nutrition.title")} title={t("nutrition.mealPlan")} />

      <View style={styles.card}>
        <NutritionLabel>{t("nutrition.howLong").toUpperCase()}</NutritionLabel>
        <View style={styles.chipRow}>
          {(["DAY", "WEEK"] as const).map((option) => {
            const selected = period === option;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={option}
                onPress={() => setPeriod(option)}
                style={[styles.chip, selected && styles.chipSelected]}
                testID={`nutrition-plan-period-${option.toLowerCase()}`}
              >
                <AivoText
                  style={[styles.chipText, selected && styles.chipTextSelected]}
                >
                  {option === "DAY"
                    ? t("nutrition.oneDay")
                    : t("nutrition.oneWeek")}
                </AivoText>
              </Pressable>
            );
          })}
        </View>

        <NutritionLabel>{t("nutrition.whichMeals").toUpperCase()}</NutritionLabel>
        <View style={styles.chipRow}>
          {MEAL_SLOTS.map((mealType) => {
            const selected = meals.includes(mealType);
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={mealType}
                onPress={() => toggleMeal(mealType)}
                style={[styles.chip, selected && styles.chipSelected]}
                testID={`nutrition-plan-meal-slot-${mealType.toLowerCase()}`}
              >
                <AivoText
                  style={[styles.chipText, selected && styles.chipTextSelected]}
                >
                  {mealTypes[mealType]}
                </AivoText>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={isBuilding || meals.length === 0}
          onPress={() => void build()}
          style={({ pressed }) => [
            styles.primaryButton,
            (isBuilding || meals.length === 0) && styles.disabled,
            pressed && styles.pressed,
          ]}
          testID="nutrition-plan-build"
        >
          <AivoText style={styles.primaryButtonText}>
            {isBuilding
              ? t("nutrition.buildingYourPlan")
              : t("nutrition.buildYourPlan")}
          </AivoText>
        </Pressable>
      </View>

      {paywall.reason ? (
        <Paywall
          actionLabel={t("subscription.paywall.cta")}
          description={t(
            paywall.reason === "quotaExceeded"
              ? "subscription.paywall.quotaExceeded"
              : "subscription.paywall.featureLocked",
          )}
          onAction={() => router.push("/profile/subscription")}
          testID="nutrition-plan-paywall"
          title={t("subscription.paywall.title")}
        />
      ) : null}

      {plan ? (
        plan.days.map((day) => (
          <View key={day.dayIndex} style={styles.dayCard}>
            <View style={styles.dayHeader}>
              <AivoText style={styles.dayTitle}>
                {day.dayIndex === 0
                  ? t("common.today")
                  : t("nutrition.dayNumber", {
                      number: formatNumber(locale, day.dayIndex + 1),
                    })}
              </AivoText>
              <AivoText style={styles.dayMeta}>
                {formatNumber(locale, day.nutrition.calories)} kcal ·{" "}
                {formatNumber(locale, day.estimatedCost)} ₫
              </AivoText>
            </View>

            {day.meals.map((meal) => (
              <View key={meal.id} style={styles.mealRow}>
                <AivoText style={styles.mealSlot}>{mealTypes[meal.mealType]}</AivoText>
                <AivoText style={styles.mealName}>{meal.name}</AivoText>
                <AivoText style={styles.mealMeta}>
                  {formatNumber(locale, meal.nutrition.calories)} kcal ·{" "}
                  {formatNumber(locale, meal.nutrition.protein)}g protein ·{" "}
                  {t("common.minutesShort", {
                    minutes: formatNumber(locale, meal.prepMinutes),
                  })}
                </AivoText>

                {meal.completed ? (
                  <AivoText style={styles.completed}>{t("nutrition.logged")}</AivoText>
                ) : (
                  <View style={styles.mealActions}>
                    <Pressable
                      accessibilityRole="button"
                      disabled={isBusy}
                      onPress={() => void replace(meal.id)}
                      style={styles.swapButton}
                    >
                      <AivoText style={styles.swapButtonText}>
                        {t("nutrition.swap")}
                      </AivoText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      disabled={isBusy}
                      onPress={() => void complete(meal.id)}
                      style={styles.completeButton}
                    >
                      <AivoText style={styles.completeButtonText}>
                        {t("nutrition.iAteThis")}
                      </AivoText>
                    </Pressable>
                  </View>
                )}
              </View>
            ))}
          </View>
        ))
      ) : (
        <AivoText style={styles.muted}>{t("nutrition.buildPlanHint")}</AivoText>
      )}

      {errorMessage ? <NutritionError>{errorMessage}</NutritionError> : null}

      <Pressable
        accessibilityRole="button"
        // The diary of today lives in the Plan. `navigate` returns to it when
        // the plan was opened from the diary, and switches to the Plan when
        // the plan was opened from the Meals tab, instead of stacking a
        // second diary on top of the plan.
        onPress={() => router.navigate("/plan/nutrition")}
        style={({ pressed }) => [
          styles.outlineButton,
          pressed && styles.pressed,
        ]}
      >
        <AivoText style={styles.outlineButtonText}>{t("common.today")}</AivoText>
      </Pressable>
    </ScrollView>
  );
}

/**
 * The styles of the meal plan screen.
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
        content: {
          paddingHorizontal: NutritionSpacing.lg,
          gap: NutritionSpacing.lg,
        },
        card: {
          backgroundColor: colors.surface,
          borderRadius: NutritionRadius.xl,
          padding: NutritionSpacing.lg,
          gap: NutritionSpacing.md,
        },
        chipRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: NutritionSpacing.sm,
        },
        chip: {
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.lg,
          borderRadius: NutritionRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.surface,
        },
        chipSelected: {
          borderColor: colors.brand,
          backgroundColor: colors.mist,
        },
        chipText: {
          color: colors.muted,
          fontSize: 15,
          fontWeight: "700",
        },
        chipTextSelected: {
          color: colors.brand,
        },
        primaryButton: {
          backgroundColor: colors.brandSurface,
          borderRadius: NutritionRadius.pill,
          minHeight: MIN_TOUCH_TARGET + 8,
          alignItems: "center",
          justifyContent: "center",
        },
        primaryButtonText: {
          color: colors.surface,
          fontSize: 16,
          fontWeight: "700",
        },
        outlineButton: {
          borderRadius: NutritionRadius.pill,
          borderWidth: 1,
          borderColor: colors.brand,
          minHeight: MIN_TOUCH_TARGET,
          alignItems: "center",
          justifyContent: "center",
        },
        outlineButtonText: {
          color: colors.brand,
          fontSize: 15,
          fontWeight: "700",
        },
        dayCard: {
          backgroundColor: colors.surface,
          borderRadius: NutritionRadius.xl,
          padding: NutritionSpacing.lg,
          gap: NutritionSpacing.md,
        },
        dayHeader: {
          flexDirection: "row",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: NutritionSpacing.md,
          flexWrap: "wrap",
        },
        dayTitle: {
          color: colors.ink,
          fontSize: 17,
          fontWeight: "800",
        },
        dayMeta: {
          color: colors.muted,
          fontSize: 14,
          flexShrink: 1,
        },
        mealRow: {
          backgroundColor: colors.canvas,
          borderRadius: NutritionRadius.lg,
          padding: NutritionSpacing.md,
          gap: NutritionSpacing.xs,
        },
        mealSlot: {
          color: colors.brand,
          fontSize: 12,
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
          fontSize: 14,
        },
        mealActions: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: NutritionSpacing.sm,
          marginTop: NutritionSpacing.sm,
        },
        swapButton: {
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.lg,
          borderRadius: NutritionRadius.pill,
          borderWidth: 1,
          borderColor: colors.line,
        },
        swapButtonText: {
          color: colors.muted,
          fontSize: 14,
          fontWeight: "600",
        },
        completeButton: {
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.lg,
          borderRadius: NutritionRadius.pill,
          backgroundColor: colors.brandSurface,
        },
        completeButtonText: {
          color: colors.surface,
          fontSize: 14,
          fontWeight: "700",
        },
        completed: {
          color: colors.brand,
          fontSize: 14,
          fontWeight: "700",
          marginTop: NutritionSpacing.sm,
        },
        muted: {
          color: colors.muted,
          fontSize: 15,
          lineHeight: 22,
        },
        disabled: {
          opacity: 0.5,
        },
        pressed: {
          opacity: 0.7,
        },
      }),
    [colors],
  );
}
