import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MEAL_TYPE_LABELS } from "@aivo/nutrition-content";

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
  NutritionColors,
  NutritionRadius,
  NutritionSpacing,
} from "../theme";

/**
 * The nutrition home screen of the mobile app.
 *
 * It shows the progress of the day, the scan action and the diary of the day.
 * Every number comes from the server.
 */
export function NutritionHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { loadState, today, meals, errorMessage, removeMeal } =
    useNutritionDiary();

  if (loadState === "loading") {
    return (
      <View
        style={[styles.screen, styles.centered, { paddingTop: insets.top }]}
      >
        <Text style={styles.mutedText}>Loading your nutrition...</Text>
      </View>
    );
  }

  if (loadState === "error") {
    return (
      <View
        style={[styles.screen, styles.centered, { paddingTop: insets.top }]}
      >
        <NutritionTitle>We couldn&apos;t load your nutrition</NutritionTitle>
        <NutritionLead>{errorMessage ?? "Something went wrong."}</NutritionLead>
      </View>
    );
  }

  const consumed = today?.consumed;
  const target = today?.target;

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
      <NutritionTitle>Nutrition</NutritionTitle>

      <View style={styles.card}>
        <NutritionLabel>TODAY</NutritionLabel>

        {target ? (
          <>
            <View style={styles.calorieRow}>
              <Text style={styles.calorieValue}>
                {consumed?.calories.toLocaleString("en-US") ?? 0}
              </Text>
              <Text style={styles.calorieTarget}>
                {" "}
                / {target.calories.toLocaleString("en-US")} kcal
              </Text>
            </View>

            <View style={styles.bars}>
              <NutritionBar
                current={consumed?.protein ?? 0}
                label="Protein"
                target={target.proteinGrams}
                unit="g"
              />
              <NutritionBar
                current={consumed?.carbohydrates ?? 0}
                label="Carbs"
                target={target.carbohydrateGrams}
                unit="g"
              />
              <NutritionBar
                current={consumed?.fat ?? 0}
                label="Fat"
                target={target.fatGrams}
                unit="g"
              />
            </View>
          </>
        ) : (
          <NutritionLead>
            AIVO doesn&apos;t have a nutrition target for you yet. Finish your
            plan and it will set one.
          </NutritionLead>
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/nutrition/scan")}
        style={({ pressed }) => [styles.scanButton, pressed && styles.pressed]}
        testID="nutrition-scan-cta"
      >
        <Text style={styles.scanButtonText}>📷 Scan my food</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/nutrition/recommendations")}
        style={({ pressed }) => [
          styles.secondaryButton,
          pressed && styles.pressed,
        ]}
        testID="nutrition-recommendations-cta"
      >
        <Text style={styles.secondaryButtonText}>What should I eat?</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/nutrition/meal-plan")}
        style={({ pressed }) => [
          styles.secondaryButton,
          pressed && styles.pressed,
        ]}
        testID="nutrition-meal-plan-cta"
      >
        <Text style={styles.secondaryButtonText}>Meal plan</Text>
      </Pressable>

      <View style={styles.section}>
        <NutritionLabel>TODAY&apos;S MEALS</NutritionLabel>

        {meals.length === 0 ? (
          <NutritionLead>
            Nothing logged yet. Take a photo of your meal and AIVO will help
            estimate it.
          </NutritionLead>
        ) : (
          meals.map((meal) => (
            <View
              key={meal.id}
              style={styles.mealRow}
              testID="nutrition-meal-row"
            >
              <View style={styles.mealText}>
                <Text style={styles.mealSlot}>
                  {MEAL_TYPE_LABELS[meal.type]}
                </Text>
                <Text style={styles.mealName}>
                  {meal.foods.map((food) => food.name).join(", ") ||
                    "Logged meal"}
                </Text>
                <Text style={styles.mealMeta}>
                  {meal.nutrition.calories.toLocaleString("en-US")} kcal ·{" "}
                  {meal.nutrition.protein}g protein
                </Text>
              </View>
              <Pressable
                accessibilityLabel={`Remove the ${MEAL_TYPE_LABELS[meal.type]} meal`}
                accessibilityRole="button"
                onPress={() => void removeMeal(meal.id)}
                style={styles.removeButton}
              >
                <Text style={styles.removeButtonText}>Remove</Text>
              </Pressable>
            </View>
          ))
        )}
      </View>

      {errorMessage ? <NutritionError>{errorMessage}</NutritionError> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: NutritionColors.canvas,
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
    color: NutritionColors.muted,
    fontSize: 14,
  },
  card: {
    backgroundColor: NutritionColors.surface,
    borderRadius: NutritionRadius.lg,
    padding: NutritionSpacing.xl,
    gap: NutritionSpacing.md,
  },
  calorieRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
  },
  calorieValue: {
    color: NutritionColors.ink,
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: -1.4,
  },
  calorieTarget: {
    color: NutritionColors.muted,
    fontSize: 16,
    fontWeight: "700",
  },
  bars: {
    gap: NutritionSpacing.md,
    marginTop: NutritionSpacing.sm,
  },
  scanButton: {
    backgroundColor: NutritionColors.lime,
    borderRadius: NutritionRadius.pill,
    minHeight: MIN_TOUCH_TARGET + 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: NutritionSpacing.xl,
  },
  scanButtonText: {
    color: NutritionColors.forest,
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryButton: {
    backgroundColor: NutritionColors.surface,
    borderRadius: NutritionRadius.pill,
    borderWidth: 1,
    borderColor: NutritionColors.line,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: NutritionSpacing.xl,
  },
  secondaryButtonText: {
    color: NutritionColors.forest,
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
    backgroundColor: NutritionColors.surface,
    borderRadius: NutritionRadius.md,
    padding: NutritionSpacing.lg,
  },
  mealText: {
    flex: 1,
    gap: 2,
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
  removeButton: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    paddingHorizontal: NutritionSpacing.md,
  },
  removeButtonText: {
    color: NutritionColors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
});
