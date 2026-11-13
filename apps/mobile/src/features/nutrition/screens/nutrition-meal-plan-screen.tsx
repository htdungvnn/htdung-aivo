import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MealPlan, MealType } from "@aivo/types";
import { MEAL_TYPE_LABELS } from "@aivo/nutrition-content";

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
  NutritionTitle,
} from "../components/typography";
import {
  MIN_TOUCH_TARGET,
  NutritionColors,
  NutritionRadius,
  NutritionSpacing,
} from "../theme";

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
  const { getToken } = useAuth();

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
      setErrorMessage(
        caught instanceof Error
          ? caught.message
          : "We couldn't build your plan.",
      );
    } finally {
      setIsBuilding(false);
    }
  }, [meals, period, getToken]);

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
        setErrorMessage(
          caught instanceof Error
            ? caught.message
            : "We couldn't swap that meal.",
        );
      } finally {
        setIsBusy(false);
      }
    },
    [getToken, plan],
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
        setErrorMessage(
          caught instanceof Error
            ? caught.message
            : "We couldn't mark that meal.",
        );
      } finally {
        setIsBusy(false);
      }
    },
    [getToken, plan],
  );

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
      <NutritionTitle>Meal Plan</NutritionTitle>

      <View style={styles.card}>
        <NutritionLabel>HOW LONG?</NutritionLabel>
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
                <Text
                  style={[styles.chipText, selected && styles.chipTextSelected]}
                >
                  {option === "DAY" ? "One day" : "One week"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <NutritionLabel>WHICH MEALS?</NutritionLabel>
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
                <Text
                  style={[styles.chipText, selected && styles.chipTextSelected]}
                >
                  {MEAL_TYPE_LABELS[mealType]}
                </Text>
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
          <Text style={styles.primaryButtonText}>
            {isBuilding ? "Building your plan..." : "Build my plan"}
          </Text>
        </Pressable>
      </View>

      {plan ? (
        plan.days.map((day) => (
          <View key={day.dayIndex} style={styles.dayCard}>
            <View style={styles.dayHeader}>
              <Text style={styles.dayTitle}>
                {day.dayIndex === 0 ? "Today" : `Day ${day.dayIndex + 1}`}
              </Text>
              <Text style={styles.dayMeta}>
                {day.nutrition.calories.toLocaleString("en-US")} kcal ·{" "}
                {day.estimatedCost.toLocaleString("en-US")} ₫
              </Text>
            </View>

            {day.meals.map((meal) => (
              <View key={meal.id} style={styles.mealRow}>
                <Text style={styles.mealSlot}>
                  {MEAL_TYPE_LABELS[meal.mealType]}
                </Text>
                <Text style={styles.mealName}>{meal.name}</Text>
                <Text style={styles.mealMeta}>
                  {meal.nutrition.calories.toLocaleString("en-US")} kcal ·{" "}
                  {meal.nutrition.protein}g protein · {meal.prepMinutes} min
                </Text>

                {meal.completed ? (
                  <Text style={styles.completed}>Logged</Text>
                ) : (
                  <View style={styles.mealActions}>
                    <Pressable
                      accessibilityRole="button"
                      disabled={isBusy}
                      onPress={() => void replace(meal.id)}
                      style={styles.swapButton}
                    >
                      <Text style={styles.swapButtonText}>Swap</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      disabled={isBusy}
                      onPress={() => void complete(meal.id)}
                      style={styles.completeButton}
                    >
                      <Text style={styles.completeButtonText}>I ate this</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            ))}
          </View>
        ))
      ) : (
        <Text style={styles.muted}>
          Build a plan and AIVO will fill your week with dishes that fit your
          targets, your budget and the time you have.
        </Text>
      )}

      {errorMessage ? <NutritionError>{errorMessage}</NutritionError> : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace("/nutrition")}
        style={({ pressed }) => [
          styles.outlineButton,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.outlineButtonText}>Back to today</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: NutritionColors.canvas,
  },
  content: {
    paddingHorizontal: NutritionSpacing.lg,
    gap: NutritionSpacing.lg,
  },
  card: {
    backgroundColor: NutritionColors.surface,
    borderRadius: NutritionRadius.lg,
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
    borderRadius: NutritionRadius.md,
    borderWidth: 1,
    borderColor: NutritionColors.line,
    backgroundColor: NutritionColors.surface,
  },
  chipSelected: {
    borderColor: NutritionColors.forest,
    backgroundColor: NutritionColors.mist,
  },
  chipText: {
    color: NutritionColors.muted,
    fontSize: 15,
    fontWeight: "700",
  },
  chipTextSelected: {
    color: NutritionColors.forest,
  },
  primaryButton: {
    backgroundColor: NutritionColors.forest,
    borderRadius: NutritionRadius.pill,
    minHeight: MIN_TOUCH_TARGET + 8,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  outlineButton: {
    borderRadius: NutritionRadius.pill,
    borderWidth: 1,
    borderColor: NutritionColors.forest,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineButtonText: {
    color: NutritionColors.forest,
    fontSize: 15,
    fontWeight: "700",
  },
  dayCard: {
    backgroundColor: NutritionColors.surface,
    borderRadius: NutritionRadius.lg,
    padding: NutritionSpacing.lg,
    gap: NutritionSpacing.md,
  },
  dayHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: NutritionSpacing.md,
  },
  dayTitle: {
    color: NutritionColors.ink,
    fontSize: 17,
    fontWeight: "800",
  },
  dayMeta: {
    color: NutritionColors.muted,
    fontSize: 13,
  },
  mealRow: {
    backgroundColor: NutritionColors.canvas,
    borderRadius: NutritionRadius.md,
    padding: NutritionSpacing.md,
    gap: NutritionSpacing.xs,
  },
  mealSlot: {
    color: NutritionColors.forest,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    opacity: 0.7,
  },
  mealName: {
    color: NutritionColors.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  mealMeta: {
    color: NutritionColors.muted,
    fontSize: 13,
  },
  mealActions: {
    flexDirection: "row",
    gap: NutritionSpacing.sm,
    marginTop: NutritionSpacing.sm,
  },
  swapButton: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    paddingHorizontal: NutritionSpacing.lg,
    borderRadius: NutritionRadius.pill,
    borderWidth: 1,
    borderColor: NutritionColors.line,
  },
  swapButtonText: {
    color: NutritionColors.muted,
    fontSize: 14,
    fontWeight: "600",
  },
  completeButton: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    paddingHorizontal: NutritionSpacing.lg,
    borderRadius: NutritionRadius.pill,
    backgroundColor: NutritionColors.forest,
  },
  completeButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  completed: {
    color: NutritionColors.forest,
    fontSize: 14,
    fontWeight: "700",
    marginTop: NutritionSpacing.sm,
  },
  muted: {
    color: NutritionColors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.7,
  },
});
