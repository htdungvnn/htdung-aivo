import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MealRecommendation, MealType } from "@aivo/types";
import {
  MEAL_BY_ID,
  MEAL_TYPE_LABELS,
  RECOMMENDATION_REASON_LABELS,
} from "@aivo/nutrition-content";

import { useAuth } from "../../auth/hooks/use-auth";
import { createMeal, getRecommendations } from "../api";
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
 * The recommendation screen of the mobile app.
 *
 * The server knows the targets, the consumed nutrition and the preferences of
 * the user. The client only sends the filters the user chose.
 */
export function NutritionRecommendationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getToken } = useAuth();

  const [mealType, setMealType] = useState<MealType>("LUNCH");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [remaining, setRemaining] = useState<{
    calories: number;
    protein: number;
  } | null>(null);
  const [recommendations, setRecommendations] = useState<MealRecommendation[]>(
    [],
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const run = async () => {
      const token = await getToken();
      if (!token || !active) {
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const result = await getRecommendations(token, {
          mealType,
          ...(budgetAmount
            ? { budgetAmount: Number.parseInt(budgetAmount, 10) }
            : {}),
        });

        if (!active) {
          return;
        }
        setRemaining({
          calories: result.remaining.calories,
          protein: result.remaining.protein,
        });
        setRecommendations(result.recommendations);
        setNotice(result.notice);
      } catch (caught) {
        if (!active) {
          return;
        }
        setErrorMessage(
          caught instanceof Error
            ? caught.message
            : "We couldn't find a match for you.",
        );
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void run();

    return () => {
      active = false;
    };
  }, [budgetAmount, getToken, mealType]);

  const log = useCallback(
    async (recommendation: MealRecommendation) => {
      const token = await getToken();
      if (!token) {
        return;
      }

      const curated = MEAL_BY_ID.get(recommendation.id);
      if (!curated) {
        setErrorMessage("That suggestion is no longer available.");
        return;
      }

      try {
        await createMeal(token, {
          type: mealType,
          foods: curated.ingredients.map((ingredient) => ({
            foodId: ingredient.food.id,
            name: ingredient.food.name,
            amount: { value: ingredient.grams, unit: "GRAM" },
            grams: ingredient.grams,
          })),
        });
        router.replace("/nutrition");
      } catch (caught) {
        setErrorMessage(
          caught instanceof Error
            ? caught.message
            : "We couldn't log that meal.",
        );
      }
    },
    [getToken, mealType, router],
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
      keyboardShouldPersistTaps="handled"
      style={styles.screen}
    >
      <NutritionTitle>What should I eat?</NutritionTitle>

      <View style={styles.card}>
        <NutritionLabel>MEAL</NutritionLabel>
        <View style={styles.chipRow}>
          {MEAL_SLOTS.map((slot) => {
            const selected = mealType === slot;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={slot}
                onPress={() => setMealType(slot)}
                style={[styles.chip, selected && styles.chipSelected]}
                testID={`nutrition-recommendation-slot-${slot.toLowerCase()}`}
              >
                <Text
                  style={[styles.chipText, selected && styles.chipTextSelected]}
                >
                  {MEAL_TYPE_LABELS[slot]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <NutritionLabel>MAX BUDGET (₫)</NutritionLabel>
        <View style={styles.inputRow}>
          {["", "20", "30", "50"].map((preset) => (
            <Pressable
              accessibilityRole="button"
              key={preset || "any"}
              onPress={() => setBudgetAmount(preset)}
              style={[
                styles.preset,
                budgetAmount === preset && styles.presetSelected,
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  budgetAmount === preset && styles.chipTextSelected,
                ]}
              >
                {preset ? `${preset}k` : "Any"}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {remaining ? (
        <View style={styles.remainingCard}>
          <NutritionLabel>LEFT FOR TODAY</NutritionLabel>
          <Text style={styles.remainingValue}>
            {remaining.calories.toLocaleString("en-US")} kcal
          </Text>
          <Text style={styles.remainingMeta}>
            {remaining.protein}g protein left
          </Text>
        </View>
      ) : null}

      {isLoading ? (
        <Text style={styles.muted}>Finding a good match...</Text>
      ) : notice && recommendations.length === 0 ? (
        <Text style={styles.muted} testID="nutrition-recommendation-empty">
          {notice}
        </Text>
      ) : (
        recommendations.map((recommendation) => (
          <View
            key={recommendation.id}
            style={styles.card}
            testID={`nutrition-recommendation-${recommendation.id}`}
          >
            <View style={styles.recommendationHeader}>
              <View style={styles.recommendationText}>
                <Text style={styles.recommendationName}>
                  {recommendation.name}
                </Text>
                <Text style={styles.recommendationMeta}>
                  {recommendation.nutrition.calories.toLocaleString("en-US")}{" "}
                  kcal · {recommendation.nutrition.protein}g protein ·{" "}
                  {recommendation.prepMinutes} min
                </Text>
              </View>
              {recommendation.price ? (
                <Text style={styles.recommendationPrice}>
                  {recommendation.price.amount.toLocaleString("en-US")} ₫
                </Text>
              ) : null}
            </View>

            <View style={styles.reasonRow}>
              {recommendation.reasons.map((reason) => (
                <View key={reason} style={styles.reason}>
                  <Text style={styles.reasonText}>
                    {RECOMMENDATION_REASON_LABELS[reason]}
                  </Text>
                </View>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => void log(recommendation)}
              style={({ pressed }) => [
                styles.outlineButton,
                pressed && styles.pressed,
              ]}
              testID={`nutrition-recommendation-choose-${recommendation.id}`}
            >
              <Text style={styles.outlineButtonText}>Log this meal</Text>
            </Pressable>
          </View>
        ))
      )}

      {errorMessage ? <NutritionError>{errorMessage}</NutritionError> : null}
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
  inputRow: {
    flexDirection: "row",
    gap: NutritionSpacing.sm,
  },
  preset: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    paddingHorizontal: NutritionSpacing.lg,
    borderRadius: NutritionRadius.md,
    borderWidth: 1,
    borderColor: NutritionColors.line,
  },
  presetSelected: {
    borderColor: NutritionColors.forest,
    backgroundColor: NutritionColors.mist,
  },
  presetText: {
    color: NutritionColors.muted,
    fontSize: 15,
    fontWeight: "700",
  },
  remainingCard: {
    backgroundColor: NutritionColors.mist,
    borderRadius: NutritionRadius.lg,
    padding: NutritionSpacing.lg,
    gap: NutritionSpacing.xs,
  },
  remainingValue: {
    color: NutritionColors.forest,
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -1,
  },
  remainingMeta: {
    color: NutritionColors.forest,
    fontSize: 14,
    opacity: 0.8,
  },
  muted: {
    color: NutritionColors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  recommendationHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: NutritionSpacing.md,
  },
  recommendationText: {
    flex: 1,
    gap: 2,
  },
  recommendationName: {
    color: NutritionColors.ink,
    fontSize: 17,
    fontWeight: "800",
  },
  recommendationMeta: {
    color: NutritionColors.muted,
    fontSize: 13,
  },
  recommendationPrice: {
    color: NutritionColors.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  reasonRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: NutritionSpacing.sm,
  },
  reason: {
    backgroundColor: NutritionColors.mist,
    borderRadius: NutritionRadius.pill,
    paddingHorizontal: NutritionSpacing.md,
    paddingVertical: 6,
  },
  reasonText: {
    color: NutritionColors.forest,
    fontSize: 12,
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
  pressed: {
    opacity: 0.7,
  },
});
