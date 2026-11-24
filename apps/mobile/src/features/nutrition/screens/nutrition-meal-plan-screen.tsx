import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { formatNumber } from "@aivo/i18n";
import type { TranslationKey } from "@aivo/i18n";
import type { MealPlan, MealType } from "@aivo/types";
import { mealTypeLabels } from "@aivo/nutrition-content";

import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { FeaturePaywall } from "@/features/billing/components/feature-paywall";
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
import { useNutritionSummary } from "../hooks/use-nutrition-summary";
import {
  MealsCard,
  MealsChip,
  MealsProgressBar,
  MealsRow,
} from "../meals/components";
import { MealsRadius, MealsSpacing } from "../meals/scale";
import { useMealsColors } from "../meals/theme";

const MEAL_SLOTS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

/**
 * The meal plan screen of the mobile app.
 *
 * The screen answers the question "what do I eat today?". It opens on the
 * nutrition of the day, so the user sees where the day stands before the
 * plan is built, and it closes on the meals the plan scheduled.
 *
 * Every number comes from the server: the dashboard carries the consumed
 * calories, the target and the share of every macro, and the plan carries the
 * nutrition and the cost of every day.
 *
 * The screen carries the deep forest field of the app, so the plan reads as
 * one piece with the Meals destination that opened it.
 */
export function NutritionMealPlanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const colors = useMealsColors();
  const { locale, t } = useLocale();
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();
  const summary = useNutritionSummary();
  const { refresh: refreshSummary } = summary;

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
  // `read` is stable; the object of the hook is new on every render.
  const { reason: paywallReason, read: readPaywall } = usePaywall();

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
      if (readPaywall(caught) !== null) {
        return;
      }

      setErrorMessage(failureMessage(caught, "nutrition.unableToBuild"));
    } finally {
      setIsBuilding(false);
    }
  }, [meals, period, getToken, failureMessage, readPaywall]);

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
        // The swap is metered (MEAL_REPLACEMENT): a refusal is a paywall.
        if (readPaywall(caught) === null) {
          setErrorMessage(failureMessage(caught, "nutrition.unableToSwap"));
        }
      } finally {
        setIsBusy(false);
      }
    },
    [getToken, plan, failureMessage, readPaywall],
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
        // The meal changed what the day holds, so the summary of the day is
        // stale now.
        refreshSummary();
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "nutrition.unableToMark"));
      } finally {
        setIsBusy(false);
      }
    },
    [getToken, plan, failureMessage, refreshSummary],
  );

  const mealTypes = mealTypeLabels(locale);
  const today = plan?.days[0] ?? null;

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + MealsSpacing.xl,
          paddingBottom: insets.bottom + MealsSpacing.xxl,
        },
      ]}
      style={styles.screen}
    >
      {/*
        A pushed screen always has a way back. The eyebrow names the
        nutrition, because the plan opens from the Plan and from the Meals.
      */}
      <ScreenHeader eyebrow={t("nutrition.title")} title={t("nutrition.mealPlan")} />

      <FeaturePaywall reason={paywallReason} testID="nutrition-plan-paywall" />

      {/*
        The nutrition of the day. The target, the calories that were eaten
        and the three macros come from the dashboard of the server.
      */}
      <MealsCard testID="nutrition-plan-summary">
        <View style={styles.summaryHeader}>
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("common.today").toUpperCase()}
          </AivoText>

          {summary.calorieTarget === null ? null : (
            <AivoText style={[styles.summaryMeta, { color: colors.muted }]}>
              {t("nutrition.plan.goal", {
                calories: formatNumber(locale, summary.calorieTarget),
              })}
            </AivoText>
          )}
        </View>

        <View style={styles.calorieRow}>
          <AivoText style={[styles.calorieValue, { color: colors.ink }]}>
            {summary.consumedCalories === null
              ? "—"
              : formatNumber(locale, summary.consumedCalories)}
          </AivoText>

          <AivoText style={[styles.calorieTarget, { color: colors.muted }]}>
            {summary.calorieTarget === null
              ? ""
              : `/ ${formatNumber(locale, summary.calorieTarget)} kcal`}
          </AivoText>
        </View>

        <View style={styles.bars}>
          {summary.macros.map((macro) => (
            <MealsProgressBar
              key={macro.id}
              color={macroColor(macro.id, colors)}
              label={macroLabel(macro.id, t)}
              progress={macro.progress}
              testID={`nutrition-plan-macro-${macro.id}`}
              value={
                macro.consumed === null
                  ? "—"
                  : macro.target === null
                    ? `${formatNumber(locale, macro.consumed)} g`
                    : `${formatNumber(locale, macro.consumed)} / ${formatNumber(
                        locale,
                        macro.target,
                      )} g`
              }
            />
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/plan/nutrition/scan")}
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: colors.brandSurface },
            pressed ? styles.pressed : null,
          ]}
          testID="nutrition-plan-scan"
        >
          <Ionicons color={colors.onBrand} name="camera" size={20} />

          <AivoText style={[styles.primaryButtonText, { color: colors.onBrand }]}>
            {t("nutrition.scanMyFood")}
          </AivoText>
        </Pressable>

        {/*
          The four shortcuts of the nutrition. They lead to the screens that
          already exist, so the plan never grows a destination of its own.
        */}
        <View style={styles.quickActions}>
          <QuickAction
            label={t("nutrition.whatShouldIEat")}
            onPress={() => router.push("/plan/nutrition/recommendations")}
            selected
            testID="nutrition-plan-recommendations"
          />

          <QuickAction
            label={t("nutrition.mealPlan")}
            onPress={() => router.push("/meals/plan")}
            testID="nutrition-plan-plan"
          />

          <QuickAction
            label={t("nutrition.library.title")}
            onPress={() => router.push("/plan/nutrition/log")}
            testID="nutrition-plan-library"
          />

          <QuickAction
            label={t("nutrition.history.title")}
            onPress={() => router.push("/plan/nutrition/history")}
            testID="nutrition-plan-history"
          />
        </View>
      </MealsCard>

      {/*
        The generator of the plan. It collects the two constraints of the
        plan: how long it covers and which meals it carries.
      */}
      <MealsCard testID="nutrition-plan-config">
        <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
          {t("nutrition.howLong").toUpperCase()}
        </AivoText>

        <View style={styles.chipRow}>
          {(["DAY", "WEEK"] as const).map((option) => (
            <MealsChip
              key={option}
              label={
                option === "DAY"
                  ? t("nutrition.oneDay")
                  : t("nutrition.oneWeek")
              }
              onPress={() => setPeriod(option)}
              selected={period === option}
              testID={`nutrition-plan-period-${option.toLowerCase()}`}
            />
          ))}
        </View>

        <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
          {t("nutrition.whichMeals").toUpperCase()}
        </AivoText>

        <View style={styles.chipRow}>
          {MEAL_SLOTS.map((mealType) => (
            <MealsChip
              key={mealType}
              label={mealTypes[mealType]}
              onPress={() => toggleMeal(mealType)}
              selected={meals.includes(mealType)}
              testID={`nutrition-plan-meal-slot-${mealType.toLowerCase()}`}
            />
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={isBuilding || meals.length === 0}
          onPress={() => void build()}
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: colors.brandSurface },
            isBuilding || meals.length === 0 ? styles.disabled : null,
            pressed ? styles.pressed : null,
          ]}
          testID="nutrition-plan-build"
        >
          <AivoText style={[styles.primaryButtonText, { color: colors.onBrand }]}>
            {isBuilding
              ? t("nutrition.buildingYourPlan")
              : t("nutrition.buildYourPlan")}
          </AivoText>

          <Ionicons color={colors.onBrand} name="arrow-forward" size={18} />
        </Pressable>
      </MealsCard>

      {/*
        The meals the plan scheduled for today.
      */}
      {today ? (
        <MealsCard testID="nutrition-plan-day">
          <View style={styles.dayHeader}>
            <AivoText style={[styles.dayTitle, { color: colors.ink }]}>
              {t("common.today")}
            </AivoText>

            <View
              style={[styles.dayTotal, { backgroundColor: colors.surfaceLow }]}
            >
              <AivoText style={[styles.dayTotalText, { color: colors.brand }]}>
                {t("nutrition.plan.dayTotal", {
                  calories: formatNumber(locale, today.nutrition.calories),
                  cost: formatNumber(locale, today.estimatedCost),
                })}
              </AivoText>
            </View>
          </View>

          {today.meals.map((meal) => (
            <MealsRow key={meal.id} testID={`nutrition-plan-meal-${meal.id}`}>
              <View style={styles.mealHeader}>
                <AivoText style={[styles.mealSlot, { color: colors.brand }]}>
                  {mealTypes[meal.mealType]}
                </AivoText>

                <View style={styles.mealTime}>
                  <Ionicons color={colors.muted} name="time-outline" size={14} />

                  <AivoText style={[styles.mealMeta, { color: colors.muted }]}>
                    {t("common.minutesShort", {
                      minutes: formatNumber(locale, meal.prepMinutes),
                    })}
                  </AivoText>
                </View>
              </View>

              <AivoText style={[styles.mealName, { color: colors.ink }]}>
                {meal.name}
              </AivoText>

              <AivoText style={[styles.mealMeta, { color: colors.muted }]}>
                {t("nutrition.kcalAndProtein", {
                  calories: formatNumber(locale, meal.nutrition.calories),
                  protein: formatNumber(locale, meal.nutrition.protein),
                })}
              </AivoText>

              {meal.completed ? (
                <AivoText style={[styles.completed, { color: colors.brand }]}>
                  {t("nutrition.logged")}
                </AivoText>
              ) : (
                <View style={styles.mealActions}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isBusy}
                    onPress={() => void replace(meal.id)}
                    style={({ pressed }) => [
                      styles.swapButton,
                      {
                        backgroundColor: colors.surfaceHigh,
                        borderColor: colors.line,
                      },
                      pressed ? styles.pressed : null,
                    ]}
                    testID={`nutrition-plan-swap-${meal.id}`}
                  >
                    <AivoText style={[styles.swapButtonText, { color: colors.ink }]}>
                      {t("nutrition.swap")}
                    </AivoText>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    disabled={isBusy}
                    onPress={() => void complete(meal.id)}
                    style={({ pressed }) => [
                      styles.completeButton,
                      { backgroundColor: colors.brandSurface },
                      pressed ? styles.pressed : null,
                    ]}
                    testID={`nutrition-plan-complete-${meal.id}`}
                  >
                    <AivoText
                      style={[styles.completeButtonText, { color: colors.onBrand }]}
                    >
                      {t("nutrition.iAteThis")}
                    </AivoText>
                  </Pressable>
                </View>
              )}
            </MealsRow>
          ))}
        </MealsCard>
      ) : (
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("nutrition.buildPlanHint")}
        </AivoText>
      )}

      {errorMessage ? (
        <AivoText style={[styles.error, { color: colors.danger }]}>
          {errorMessage}
        </AivoText>
      ) : null}
    </ScrollView>
  );
}

/**
 * One shortcut of the nutrition.
 *
 * The shortcut is a small pill of the card of the day. The one that leads to
 * the screen the user is on wears the green of the brand, so the place of the
 * user is never carried by the shape alone.
 */
function QuickAction({
  label,
  onPress,
  selected,
  testID,
}: {
  /** The word of the shortcut. */
  label: string;
  /** What happens when the shortcut is pressed. */
  onPress: () => void;
  /** True when the shortcut leads to the screen that is open. */
  selected?: boolean;
  testID?: string;
}) {
  const colors = useMealsColors();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.quickAction,
        {
          backgroundColor: selected ? colors.surfaceHigh : colors.surfaceLow,
          borderColor: selected ? colors.brand : colors.line,
        },
        pressed ? styles.pressed : null,
      ]}
      testID={testID}
    >
      <AivoText
        style={[
          styles.quickActionText,
          { color: selected ? colors.brand : colors.ink },
        ]}
      >
        {label}
      </AivoText>
    </Pressable>
  );
}

/**
 * The name of a macro, in the language of the visitor.
 */
function macroLabel(
  id: "protein" | "carbohydrates" | "fat",
  t: (key: TranslationKey) => string,
): string {
  if (id === "protein") {
    return t("nutrition.macroProtein");
  }

  if (id === "carbohydrates") {
    return t("nutrition.macroCarbs");
  }

  return t("nutrition.macroFat");
}

/**
 * The color of a macro.
 *
 * The three macros wear three different steps of the forest, so the eye can
 * tell them apart without reading the label.
 */
function macroColor(
  id: "protein" | "carbohydrates" | "fat",
  colors: ReturnType<typeof useMealsColors>,
): string {
  if (id === "protein") {
    return colors.brand;
  }

  if (id === "carbohydrates") {
    return colors.tertiary;
  }

  return colors.brandSurface;
}

/**
 * The styles of the meal plan screen.
 *
 * The colors follow the forest field of the app, so the stylesheet is rebuilt
 * when the visitor switches between the dark and the light theme.
 */
function useStyles() {
  const colors = useMealsColors();

  return useMemo(
    () =>
      StyleSheet.create({
        screen: {
          flex: 1,
          backgroundColor: colors.canvas,
        },
        content: {
          paddingHorizontal: MealsSpacing.lg,
          gap: MealsSpacing.lg,
        },
        summaryHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: MealsSpacing.md,
        },
        summaryMeta: {
          fontSize: 14,
          lineHeight: 20,
          fontWeight: "600",
        },
        eyebrow: {
          fontSize: 12,
          lineHeight: 17,
          fontWeight: "700",
          letterSpacing: 1.2,
        },
        calorieRow: {
          flexDirection: "row",
          alignItems: "baseline",
          flexWrap: "wrap",
        },
        calorieValue: {
          fontSize: 36,
          lineHeight: 44,
          fontWeight: "800",
          letterSpacing: -1,
        },
        calorieTarget: {
          fontSize: 16,
          lineHeight: 24,
          fontWeight: "600",
        },
        bars: {
          gap: MealsSpacing.md,
        },
        primaryButton: {
          minHeight: 52,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: MealsSpacing.sm,
          borderRadius: MealsRadius.chip,
        },
        primaryButtonText: {
          fontSize: 16,
          lineHeight: 24,
          fontWeight: "800",
        },
        quickActions: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: MealsSpacing.sm,
          paddingTop: MealsSpacing.md,
          borderTopWidth: 1,
          borderTopColor: colors.line,
        },
        quickAction: {
          flexGrow: 1,
          flexBasis: "45%",
          minHeight: 40,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: MealsSpacing.md,
          borderRadius: MealsRadius.chip,
          borderWidth: 1,
        },
        quickActionText: {
          fontSize: 14,
          lineHeight: 20,
          fontWeight: "600",
          textAlign: "center",
        },
        chipRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: MealsSpacing.sm,
        },
        dayHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: MealsSpacing.md,
          flexWrap: "wrap",
        },
        dayTitle: {
          fontSize: 18,
          lineHeight: 24,
          fontWeight: "800",
        },
        dayTotal: {
          paddingHorizontal: MealsSpacing.md,
          paddingVertical: 6,
          borderRadius: MealsRadius.pill,
        },
        dayTotalText: {
          fontSize: 12,
          lineHeight: 17,
          fontWeight: "700",
        },
        mealHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: MealsSpacing.sm,
        },
        mealSlot: {
          fontSize: 12,
          lineHeight: 17,
          fontWeight: "700",
          letterSpacing: 1.2,
        },
        mealTime: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
        },
        mealName: {
          fontSize: 16,
          lineHeight: 24,
          fontWeight: "700",
        },
        mealMeta: {
          fontSize: 14,
          lineHeight: 20,
        },
        mealActions: {
          flexDirection: "row",
          gap: MealsSpacing.sm,
          marginTop: MealsSpacing.xs,
        },
        swapButton: {
          flex: 1,
          minHeight: 44,
          justifyContent: "center",
          paddingHorizontal: MealsSpacing.md,
          borderRadius: MealsRadius.chip,
          borderWidth: 1,
        },
        swapButtonText: {
          fontSize: 14,
          lineHeight: 20,
          fontWeight: "600",
          textAlign: "center",
        },
        completeButton: {
          flex: 1,
          minHeight: 44,
          justifyContent: "center",
          paddingHorizontal: MealsSpacing.md,
          borderRadius: MealsRadius.chip,
        },
        completeButtonText: {
          fontSize: 14,
          lineHeight: 20,
          fontWeight: "700",
          textAlign: "center",
        },
        completed: {
          fontSize: 14,
          lineHeight: 20,
          fontWeight: "700",
          marginTop: MealsSpacing.xs,
        },
        muted: {
          fontSize: 15,
          lineHeight: 22,
        },
        error: {
          fontSize: 14,
          lineHeight: 20,
          fontWeight: "600",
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
