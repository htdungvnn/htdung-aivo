import { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { MealType } from "@aivo/types";
import {
  historyDays,
  mealDisplayName,
  mealTypeLabels,
} from "@aivo/nutrition-content";
import { formatNumber, longDateLabel } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Panel } from "@/components/panel";
import { ScreenHeader } from "@/components/screen-header";
import { useLocale } from "@/features/settings/locale-provider";

import { useMealHistory } from "../hooks/use-meal-history";
import { NutritionError } from "../components/typography";
import { MealPhoto } from "../components/meal-photo";
import { MIN_TOUCH_TARGET, useNutritionColors } from "../theme";
import { NutritionRadius, NutritionSpacing } from "../scale";

/** The windows the user can browse. */
const SPANS = [7, 30] as const;

/** The slots a meal can be moved to. */
const SLOTS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

/**
 * The browser of the meal history, on the mobile app.
 *
 * The diary of the day lives on the nutrition home. This screen answers the
 * other question: what did I eat last week?
 *
 * Every number comes from the server. The screen only groups the meals it
 * received by day and moves the window the user asked for.
 */
export function MealHistoryScreen() {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { locale, t } = useLocale();

  const {
    loadState,
    meals,
    errorMessage,
    endDay,
    fromDay,
    spanDays,
    setSpanDays,
    previousWindow,
    nextWindow,
    refresh,
    moveMeal,
    movingMealId,
  } = useMealHistory();

  const days = useMemo(() => historyDays(meals), [meals]);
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
      testID="nutrition-meal-history"
    >
      <ScreenHeader
        description={t("nutrition.history.description")}
        eyebrow={t("navigation.plan")}
        title={t("nutrition.history.title")}
      />

      <Panel>
        {/*
          The sentence of the window carries both ends of the range. It used
          to be printed as a label without its values, so the screen showed
          "TỪ {FROM} ĐẾN {TO}" above the first day alone.
        */}
        <AivoText style={styles.range} testID="nutrition-history-range">
          {t("nutrition.history.range", {
            from: longDateLabel(locale, fromDay),
            to: longDateLabel(locale, endDay),
          })}
        </AivoText>

        <View style={styles.chipRow}>
          {SPANS.map((span) => {
            const selected = spanDays === span;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={span}
                onPress={() => setSpanDays(span)}
                style={[styles.chip, selected && styles.chipSelected]}
                testID={`nutrition-history-span-${span}`}
              >
                <AivoText
                  style={[styles.chipText, selected && styles.chipTextSelected]}
                >
                  {span === 7
                    ? t("nutrition.history.lastSevenDays")
                    : t("nutrition.history.lastThirtyDays")}
                </AivoText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.actionRow}>
          <Button
            label={t("nutrition.history.previous")}
            onPress={previousWindow}
            size="sm"
            testID="nutrition-history-previous"
            variant="secondary"
          />

          <Button
            label={t("nutrition.history.next")}
            onPress={nextWindow}
            size="sm"
            testID="nutrition-history-next"
            variant="secondary"
          />
        </View>
      </Panel>

      {loadState === "loading" ? (
        <AivoText style={styles.meta}>{t("common.loading")}</AivoText>
      ) : null}

      {loadState === "error" ? (
        <View style={styles.errorBox}>
          <NutritionError>
            {errorMessage ?? t("nutrition.history.failed")}
          </NutritionError>
          <Button
            label={t("common.tryAgain")}
            onPress={refresh}
            size="sm"
            testID="nutrition-history-retry"
            variant="secondary"
          />
        </View>
      ) : null}

      {loadState === "ready" && days.length === 0 ? (
        <EmptyState
          description={t("nutrition.history.empty")}
          testID="nutrition-history-empty"
          title={t("nutrition.history.title")}
        />
      ) : null}

      {loadState === "ready" && days.length > 0 ? (
        <View style={styles.list} testID="nutrition-history-days">
          {days.map((day) => (
            <Panel key={day.date} testID={`nutrition-history-day-${day.date}`}>
              <AivoText style={styles.dayTitle}>
                {longDateLabel(locale, day.date)}
              </AivoText>

              <AivoText style={styles.meta} testID="nutrition-history-total">
                {t("nutrition.history.total", {
                  calories: formatNumber(locale, day.totals.calories),
                  protein: formatNumber(locale, day.totals.protein),
                })}
              </AivoText>

              {day.meals.map((meal) => (
                <View
                  key={meal.id}
                  style={styles.mealRow}
                  testID={`nutrition-history-meal-${meal.id}`}
                >
                  {/*
                    The photo of the meal, when it has one. A meal entered
                    by hand has no photo, and a photo of an older month was
                    deleted: both show the placeholder.
                  */}
                  <View style={styles.mealMainRow}>
                    <MealPhoto
                      hasPhoto={meal.hasPhoto}
                      mealId={meal.id}
                      testID={`nutrition-history-photo-${meal.id}`}
                    />

                    <View style={styles.mealText}>
                      <AivoText style={styles.mealSlot}>
                        {mealTypes[meal.type]}
                      </AivoText>
                      <AivoText style={styles.mealName}>
                        {mealDisplayName(meal, locale) ||
                          t("nutrition.loggedMeal")}
                      </AivoText>
                      <AivoText style={styles.meta}>
                        {t("nutrition.kcalAndProtein", {
                          calories: formatNumber(locale, meal.nutrition.calories),
                          protein: formatNumber(locale, meal.nutrition.protein),
                        })}
                      </AivoText>
                    </View>
                  </View>

                  {/*
                    A meal often lands in the wrong slot. The user moves it,
                    and the diary of the day follows.
                  */}
                  <View
                    style={styles.slotRow}
                    testID={`nutrition-history-move-${meal.id}`}
                  >
                    {SLOTS.map((slot) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: meal.type === slot,
                          disabled: movingMealId === meal.id,
                        }}
                        disabled={movingMealId === meal.id}
                        key={slot}
                        onPress={() => void moveMeal(meal, slot)}
                        style={[
                          styles.slotChip,
                          meal.type === slot && styles.slotChipSelected,
                        ]}
                        testID={`nutrition-history-move-${meal.id}-${slot.toLowerCase()}`}
                      >
                        <AivoText
                          style={[
                            styles.slotChipText,
                            meal.type === slot && styles.slotChipTextSelected,
                          ]}
                        >
                          {mealTypes[slot]}
                        </AivoText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}
            </Panel>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

/**
 * The styles of the meal history.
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
        range: {
          color: colors.ink,
          fontSize: 16,
          fontWeight: "700",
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
          fontSize: 14,
          fontWeight: "700",
        },
        chipTextSelected: {
          color: colors.brand,
        },
        actionRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: NutritionSpacing.sm,
        },
        list: {
          gap: NutritionSpacing.md,
        },
        dayTitle: {
          color: colors.ink,
          fontSize: 18,
          fontWeight: "800",
          letterSpacing: -0.4,
        },
        meta: {
          color: colors.muted,
          fontSize: 14,
        },
        mealRow: {
          gap: 2,
          borderRadius: NutritionRadius.lg,
          backgroundColor: colors.canvas,
          padding: NutritionSpacing.md,
        },
        mealText: {
          gap: 2,
          flex: 1,
        },
        mealMainRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: NutritionSpacing.sm,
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
        slotRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: NutritionSpacing.sm,
          marginTop: NutritionSpacing.sm,
        },
        slotChip: {
          minHeight: MIN_TOUCH_TARGET - 8,
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.md,
          borderRadius: NutritionRadius.pill,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.surface,
        },
        slotChipSelected: {
          borderColor: colors.brand,
          backgroundColor: colors.mist,
        },
        slotChipText: {
          color: colors.muted,
          fontSize: 12,
          fontWeight: "700",
        },
        slotChipTextSelected: {
          color: colors.brand,
        },
        errorBox: {
          gap: NutritionSpacing.sm,
        },
      }),
    [colors],
  );
}
