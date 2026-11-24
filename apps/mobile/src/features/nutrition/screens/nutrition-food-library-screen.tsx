import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { MealType } from "@aivo/types";
import {
  foodDisplayName,
  mealTypeLabels,
  pickedNutrition,
} from "@aivo/nutrition-content";
import { formatNumber } from "@aivo/i18n";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Panel } from "@/components/panel";
import { ScreenHeader } from "@/components/screen-header";
import { useLocale } from "@/features/settings/locale-provider";

import { useFoodLibrary } from "../hooks/use-food-library";
import {
  NutritionError,
  NutritionLabel,
} from "../components/typography";
import { MIN_TOUCH_TARGET, useNutritionColors } from "../theme";
import { NutritionRadius, NutritionSpacing } from "../scale";

/** The meal slots of a day. */
const MEAL_SLOTS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

/**
 * The manual entry of a meal, on the mobile app.
 *
 * The food library is the fallback of the camera: when the photo is unclear or
 * the AI picked the wrong dish, the user searches the curated library and
 * writes the meal by hand.
 *
 * The screen never calculates a nutrition value. The preview uses the same
 * functions the server uses, and the diary always takes the number the server
 * sent.
 */
export function FoodLibraryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { locale, t } = useLocale();

  const [mealType, setMealType] = useState<MealType>("LUNCH");
  const [query, setQuery] = useState("");

  const {
    foods,
    picked,
    recentFoods,
    isSearching,
    isSaving,
    hasFailed,
    errorMessage,
    search,
    add,
    changePortion,
    remove,
    submit,
    logRecent,
  } = useFoodLibrary();

  const mealTypes = mealTypeLabels(locale);

  const preview = useMemo(
    () =>
      pickedNutrition(
        picked.map((entry) => ({
          food: { nutritionPer100g: entry.food.nutritionPer100g },
          grams: entry.grams,
        })),
      ),
    [picked],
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
      testID="nutrition-food-library"
    >
      <ScreenHeader
        description={t("nutrition.library.description")}
        eyebrow={t("navigation.plan")}
        title={t("nutrition.library.title")}
      />

      <Panel>
        <NutritionLabel>
          {t("nutrition.log.mealType").toUpperCase()}
        </NutritionLabel>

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
                testID={`nutrition-library-slot-${slot.toLowerCase()}`}
              >
                <AivoText
                  style={[styles.chipText, selected && styles.chipTextSelected]}
                >
                  {mealTypes[slot]}
                </AivoText>
              </Pressable>
            );
          })}
        </View>

        <AivoInput
          accessibilityLabel={t("nutrition.library.search")}
          onChangeText={setQuery}
          onSubmitEditing={() => void search(query)}
          placeholder={t("nutrition.library.searchPlaceholder")}
          returnKeyType="search"
          style={styles.searchInput}
          testID="nutrition-library-search"
          value={query}
        />

        <Button
          disabled={isSearching}
          label={
            isSearching
              ? t("nutrition.library.searching")
              : t("nutrition.library.search")
          }
          onPress={() => void search(query)}
          size="sm"
          testID="nutrition-library-search-button"
          variant="secondary"
        />
      </Panel>

      {hasFailed ? (
        <NutritionError>{errorMessage ?? t("nutrition.library.failed")}</NutritionError>
      ) : null}

      {/*
        The foods the user ate recently.

        The library is empty until the user types, so the dish the user ate
        yesterday is the shortcut they need. The section sits above the
        search results, because it is the faster path.
      */}
      {recentFoods.length > 0 ? (
        <Panel testID="nutrition-recent-foods">
          <NutritionLabel>
            {t("nutrition.recentFoods").toUpperCase()}
          </NutritionLabel>
          <AivoText style={styles.foodMeta}>
            {t("nutrition.recentFoodsHint")}
          </AivoText>

          <View style={styles.chipRow}>
            {recentFoods.map((food) => (
              <Pressable
                accessibilityRole="button"
                disabled={isSaving}
                key={`${food.name}-${food.consumedAt}`}
                onPress={() => {
                  void logRecent(food, mealType).then((logged) => {
                    if (logged) {
                      router.dismissTo("/plan/nutrition");
                    }
                  });
                }}
                style={[styles.chip, styles.recentChip]}
                testID={`nutrition-recent-food-${food.name}`}
              >
                <AivoText style={styles.recentChipText}>
                  {t("nutrition.addRecentFood", { name: food.name })}
                </AivoText>
              </Pressable>
            ))}
          </View>
        </Panel>
      ) : null}

      {foods.length > 0 ? (
        <View style={styles.list} testID="nutrition-library-results">
          {foods.map((food) => (
            <View
              key={food.id}
              style={styles.foodRow}
              testID={`nutrition-library-food-${food.id}`}
            >
              <View style={styles.foodText}>
                <AivoText style={styles.foodName}>
                  {foodDisplayName(food, locale)}
                </AivoText>
                <AivoText style={styles.foodMeta}>
                  {t("nutrition.library.per100g", {
                    calories: formatNumber(locale, food.nutritionPer100g.calories),
                  })}
                </AivoText>
                <AivoText style={styles.foodMeta}>
                  {t("nutrition.library.typicalServing", {
                    grams: formatNumber(locale, food.typicalServingGrams),
                  })}
                </AivoText>
              </View>

              <Button
                label={t("nutrition.library.add")}
                onPress={() => add(food)}
                size="sm"
                testID={`nutrition-library-add-${food.id}`}
                variant="secondary"
              />
            </View>
          ))}
        </View>
      ) : null}

      {!isSearching && !hasFailed && query.trim().length > 0 && foods.length === 0 ? (
        <EmptyState
          description={t("nutrition.library.empty")}
          testID="nutrition-library-empty"
          title={t("nutrition.library.title")}
        />
      ) : null}

      {picked.length > 0 ? (
        <Panel testID="nutrition-library-picked">
          <NutritionLabel>
            {t("nutrition.log.selected").toUpperCase()}
          </NutritionLabel>

          {picked.map((entry) => (
            <View
              key={entry.food.id}
              style={styles.pickedRow}
              testID={`nutrition-library-picked-${entry.food.id}`}
            >
              <View style={styles.foodText}>
                <AivoText style={styles.foodName}>
                  {foodDisplayName(entry.food, locale)}
                </AivoText>

                <View style={styles.portionRow}>
                  <AivoText style={styles.portionLabel}>
                    {t("nutrition.log.portion")}
                  </AivoText>
                  <AivoInput
                    accessibilityLabel={t("a11y.portionOf", {
                      name: foodDisplayName(entry.food, locale),
                    })}
                    keyboardType="number-pad"
                    onChangeText={(text) => {
                      changePortion(entry.food.id, text);
                    }}
                    selectTextOnFocus
                    style={styles.portionInput}
                    testID={`nutrition-library-grams-${entry.food.id}`}
                    value={entry.text}
                  />
                </View>
              </View>

              <Pressable
                accessibilityLabel={t("a11y.removeFood", {
                  name: foodDisplayName(entry.food, locale),
                })}
                accessibilityRole="button"
                onPress={() => remove(entry.food.id)}
                style={styles.removeButton}
              >
                <AivoText style={styles.removeButtonText}>
                  {t("common.remove")}
                </AivoText>
              </Pressable>
            </View>
          ))}

          <AivoText style={styles.foodMeta} testID="nutrition-library-total">
            {t("nutrition.kcalAndProtein", {
              calories: formatNumber(locale, preview.calories),
              protein: formatNumber(locale, preview.protein),
            })}
          </AivoText>
        </Panel>
      ) : null}

      {errorMessage && !hasFailed ? (
        <NutritionError>{errorMessage}</NutritionError>
      ) : null}

      <Button
        disabled={isSaving || picked.length === 0}
        label={
          isSaving ? t("nutrition.log.submitting") : t("nutrition.log.submit")
        }
        onPress={() => {
          void submit(mealType).then((logged) => {
            if (logged) {
              router.dismissTo("/plan/nutrition");
            }
          });
        }}
        testID="nutrition-library-submit"
      />
    </ScrollView>
  );
}

/**
 * The styles of the food library.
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
        recentChip: {
          backgroundColor: colors.mist,
          borderColor: colors.brand,
        },
        recentChipText: {
          color: colors.brand,
          fontSize: 15,
          fontWeight: "700",
        },
        searchInput: {
          minHeight: MIN_TOUCH_TARGET,
          borderRadius: NutritionRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.canvas,
          paddingHorizontal: NutritionSpacing.md,
          color: colors.ink,
          fontSize: 16,
        },
        list: {
          gap: NutritionSpacing.md,
        },
        foodRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: NutritionSpacing.md,
          backgroundColor: colors.surface,
          borderRadius: NutritionRadius.lg,
          padding: NutritionSpacing.lg,
        },
        foodText: {
          flex: 1,
          gap: 2,
        },
        foodName: {
          color: colors.ink,
          fontSize: 16,
          fontWeight: "700",
        },
        foodMeta: {
          color: colors.muted,
          fontSize: 14,
        },
        pickedRow: {
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: NutritionSpacing.md,
        },
        portionRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: NutritionSpacing.md,
          marginTop: NutritionSpacing.sm,
        },
        portionLabel: {
          color: colors.muted,
          fontSize: 14,
          fontWeight: "600",
        },
        portionInput: {
          minHeight: MIN_TOUCH_TARGET,
          width: 96,
          borderRadius: NutritionRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.canvas,
          paddingHorizontal: NutritionSpacing.md,
          color: colors.ink,
          fontSize: 16,
        },
        removeButton: {
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.sm,
        },
        removeButtonText: {
          color: colors.muted,
          fontSize: 14,
          fontWeight: "600",
        },
      }),
    [colors],
  );
}
