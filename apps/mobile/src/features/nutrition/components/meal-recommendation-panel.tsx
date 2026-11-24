import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { formatNumber } from "@aivo/i18n";
import type { TranslationKey } from "@aivo/i18n";
import type {
  MealPlan,
  MealRecommendation,
  MealType,
  RecommendationReason,
} from "@aivo/types";
import {
  MEAL_BY_ID,
  mealTypeLabels,
  recommendationReasonLabels,
} from "@aivo/nutrition-content";

import { AivoText } from "@/components/aivo-text";
import { AivoInput } from "@/components/aivo-input";
import { ErrorState } from "@/components/error-state";
import { ViewFade } from "@/components/motion";
import { Typography } from "@/constants/typography";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  createMeal,
  createMealPlan,
  getRecommendations,
} from "@/features/nutrition/api";
import { useLocale } from "@/features/settings/locale-provider";
import { FeaturePaywall } from "@/features/billing/components/feature-paywall";
import { usePaywall } from "@/features/billing/hooks/use-paywall";
import { useFailureMessage } from "@/features/settings/use-failure-message";

import { MealsCard, MealsChip, MealsRow } from "../meals/components";
import { MealImage } from "../meals/components/meal-image";
import { MealsRadius, MealsSpacing } from "../meals/scale";
import { useMealsColors } from "../meals/theme";
import { useNutritionSummary } from "../hooks/use-nutrition-summary";

/** The budgets the panel offers, in thousands of dong. */
const BUDGETS = [30, 50, 80] as const;

/** The preparation times the panel offers, in minutes. */
const TIMES = [15, 30, 45] as const;

/** The meals the plan covers. */
const PLAN_MEALS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER"];

/** The slots the setup offers. */
const MEAL_SLOTS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

/**
 * The quick filters of the dishes of today.
 *
 * The filter never re-ranks a dish: the server already ranked them. It only
 * narrows what the user reads, so the first dish the user sees is always the
 * dish the server chose.
 */
type RecommendationFilter = "goal" | "highProtein" | "diet";

/** The filter each quick filter of the interface stands for. */
const FILTERS: {
  id: RecommendationFilter;
  label: TranslationKey;
  reasons: RecommendationReason[];
}[] = [
  {
    id: "goal",
    label: "nutrition.aiMenu.filterGoal",
    reasons: ["FITS_REMAINING_CALORIES", "WITHIN_BUDGET"],
  },
  {
    id: "highProtein",
    label: "nutrition.aiMenu.filterHighProtein",
    reasons: ["HIGH_PROTEIN"],
  },
  {
    id: "diet",
    label: "nutrition.aiMenu.filterDiet",
    reasons: ["MATCHES_DIET"],
  },
];

/**
 * The panel of the AI menu.
 *
 * The panel is the answer of the Meals destination: the user gives a budget
 * and a preparation time, and the server answers the dishes that match those
 * constraints and the goals of the user, and the menu that matches the goal.
 *
 * The panel never ranks a dish and never calculates a calorie: every number
 * comes from the server.
 */
export function MealRecommendationPanel({
  view,
}: {
  /**
   * The tab of the Meals page. The panel stays mounted across both tabs, so
   * the constraints chosen in the setup drive the dishes of today.
   */
  view: "setup" | "today";
}) {
  const { locale, t } = useLocale();
  const colors = useMealsColors();
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();
  // `read` is stable, so it can sit in the dependencies of `find`, which an
  // effect runs; the object of the hook is new on every render.
  const { reason: paywallReason, read: readPaywall } = usePaywall();

  const [mealType, setMealType] = useState<MealType>("LUNCH");
  const [budget, setBudget] = useState<number | null>(null);
  const [budgetInput, setBudgetInput] = useState("");
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [maxTime, setMaxTime] = useState<number | null>(null);
  const [timeInput, setTimeInput] = useState("");
  const [timeError, setTimeError] = useState<string | null>(null);

  const [recommendations, setRecommendations] = useState<MealRecommendation[]>(
    [],
  );
  const [remaining, setRemaining] = useState<{
    calories: number;
    protein: number;
  } | null>(null);
  const [menu, setMenu] = useState<MealPlan | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [filter, setFilter] = useState<RecommendationFilter>("goal");

  const [isFinding, setIsFinding] = useState(true);
  const [isBuilding, setIsBuilding] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const summary = useNutritionSummary();

  /**
   * The dishes the current filter keeps.
   *
   * The filter never re-ranks a dish: the server already ranked them, so the
   * filter only hides the dishes that do not carry the reason the user asked
   * for.
   */
  const visibleRecommendations = useMemo(() => {
    const entry = FILTERS.find((candidate) => candidate.id === filter);

    if (!entry) {
      return recommendations;
    }

    const matching = recommendations.filter((recommendation) =>
      recommendation.reasons.some((reason) => entry.reasons.includes(reason)),
    );

    // A filter that hides everything would leave the user with an empty page
    // and no way to understand why, so the dishes stay when nothing matches.
    return matching.length > 0 ? matching : recommendations;
  }, [filter, recommendations]);

  /**
   * Apply the budget the user typed.
   *
   * The value is in thousands of dong. An empty field means "no limit", so
   * the user can always go back to the free choice.
   */
  const applyBudget = useCallback(() => {
    const value = budgetInput.trim();

    if (value === "") {
      setBudgetError(null);
      setBudget(null);

      return;
    }

    const parsed = Number(value);

    if (!Number.isFinite(parsed) || parsed <= 0) {
      setBudgetError(t("nutrition.aiMenu.invalidBudget"));

      return;
    }

    setBudgetError(null);
    setBudget(Math.round(parsed));
  }, [budgetInput, t]);

  /**
   * Apply the preparation time the user typed.
   */
  const applyTime = useCallback(() => {
    const value = timeInput.trim();

    if (value === "") {
      setTimeError(null);
      setMaxTime(null);

      return;
    }

    const parsed = Number(value);

    if (!Number.isFinite(parsed) || parsed <= 0) {
      setTimeError(t("nutrition.aiMenu.invalidTime"));

      return;
    }

    setTimeError(null);
    setMaxTime(Math.round(parsed));
  }, [t, timeInput]);

  /**
   * Ask the server for the dishes that match the constraints.
   */
  const find = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      setIsFinding(false);
      setHasError(true);

      return;
    }

    setIsFinding(true);
    setHasError(false);

    try {
      const result = await getRecommendations(token, {
        mealType,
        ...(budget === null ? {} : { budgetAmount: budget * 1000 }),
        ...(maxTime === null ? {} : { maxTimeMinutes: maxTime }),
      });

      setRemaining({
        calories: result.remaining.calories,
        protein: result.remaining.protein,
      });
      setRecommendations(result.recommendations);
      setMessage(
        result.recommendations.length === 0 ? t("nutrition.aiMenu.empty") : null,
      );
    } catch (caught) {
      // A locked feature or an exhausted quota is a paywall, not an error.
      if (readPaywall(caught) === null) {
        setHasError(true);
        setMessage(failureMessage(caught, "nutrition.aiMenu.failed"));
      }
    } finally {
      setIsFinding(false);
    }
  }, [budget, getToken, maxTime, mealType, t, failureMessage, readPaywall]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void find();
    }, 0);

    return () => clearTimeout(timer);
  }, [find]);

  /**
   * Ask the server for the menu that matches the goal.
   */
  const buildMenu = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      return;
    }

    setIsBuilding(true);

    try {
      setMenu(
        await createMealPlan(token, {
          period: "DAY",
          meals: PLAN_MEALS,
          ...(budget === null ? {} : { budgetAmount: budget * 1000 }),
          ...(maxTime === null ? {} : { maxPreparationMinutes: maxTime }),
        }),
      );
    } catch (caught) {
      if (readPaywall(caught) === null) {
        setMessage(failureMessage(caught, "nutrition.unableToBuild"));
      }
    } finally {
      setIsBuilding(false);
    }
  }, [budget, getToken, maxTime, failureMessage, readPaywall]);

  /**
   * Log a dish as a meal of the day.
   */
  const choose = useCallback(
    async (recommendation: MealRecommendation) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      const curated = MEAL_BY_ID.get(recommendation.id);

      if (!curated) {
        setMessage(t("nutrition.unavailableSuggestion"));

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
        setChosen((current) =>
          current.includes(recommendation.id)
            ? current
            : [...current, recommendation.id],
        );
        setMessage(t("nutrition.aiMenu.addedToMenu"));
      } catch (caught) {
        setMessage(failureMessage(caught, "nutrition.unableToLog"));
      }
    },
    [getToken, mealType, t, failureMessage],
  );

  const mealTypes = mealTypeLabels(locale);
  const reasons = useMemo(() => recommendationReasonLabels(locale), [locale]);

  return (
    <View style={styles.root} testID="meal-recommendation-panel">
      {/*
        The page holds two tabs. "Thiết lập bữa ăn" carries the constraints
        (budget, preparation time, meal) and the menu of the day that matches
        the goal. "Bữa ăn hôm nay" carries the dishes those constraints
        recommend. The state lives here, so switching keeps what the user
        chose and the dishes always follow the current setup.
      */}
      <FeaturePaywall reason={paywallReason} testID="meal-recommendation-paywall" />

      {/*
        A change of tab mounts the content of the other view and fades it
        in. Only the presentation mounts again: the setup and the dishes stay
        in the state of this panel.
      */}
      <ViewFade key={view} style={styles.root}>
        {view === "setup" ? (
          <MealsCard testID="meal-setup-panel">
            {/*
              The budget. The empty choice means "no limit", so the user is
              never forced to pick a number.
            */}
            <AivoText style={[styles.label, { color: colors.muted }]}>
              {t("nutrition.aiMenu.budget").toUpperCase()}
            </AivoText>

            <View style={styles.chipRow}>
              <MealsChip
                label={t("nutrition.aiMenu.anyBudget")}
                onPress={() => setBudget(null)}
                selected={budget === null}
                testID="meal-budget-any"
              />

              {BUDGETS.map((amount) => (
                <MealsChip
                  key={amount}
                  label={t("nutrition.aiMenu.thousand", { amount })}
                  onPress={() => setBudget(amount)}
                  selected={budget === amount}
                  testID={`meal-budget-${amount}`}
                />
              ))}
            </View>

            {/*
              The budget of the user. The field is in thousands of dong, so
              the number the user types stays short.
            */}
            <View style={styles.inputRow}>
              <AivoInput
                accessibilityLabel={t("nutrition.aiMenu.customBudget")}
                keyboardType="number-pad"
                onChangeText={setBudgetInput}
                onSubmitEditing={() => applyBudget()}
                placeholder={t("nutrition.aiMenu.customBudgetPlaceholder")}
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                style={[
                  styles.input,
                  {
                    color: colors.ink,
                    backgroundColor: colors.surfaceLow,
                    borderColor: colors.line,
                  },
                ]}
                testID="meal-budget-input"
                value={budgetInput}
              />

              <Pressable
                accessibilityRole="button"
                onPress={() => applyBudget()}
                style={({ pressed }) => [
                  styles.apply,
                  { backgroundColor: colors.brandSurface },
                  pressed ? styles.pressed : null,
                ]}
                testID="meal-budget-apply"
              >
                <AivoText style={[styles.applyText, { color: colors.onBrand }]}>
                  {t("nutrition.aiMenu.applyBudget")}
                </AivoText>
              </Pressable>
            </View>

            {budgetError ? (
              <AivoText style={[styles.error, { color: colors.danger }]}>
                {budgetError}
              </AivoText>
            ) : null}

            {/*
              The preparation time.
            */}
            <AivoText style={[styles.label, { color: colors.muted }]}>
              {t("nutrition.aiMenu.time").toUpperCase()}
            </AivoText>

            <View style={styles.chipRow}>
              <MealsChip
                label={t("nutrition.aiMenu.anyTime")}
                onPress={() => setMaxTime(null)}
                selected={maxTime === null}
                testID="meal-time-any"
              />

              {TIMES.map((minutes) => (
                <MealsChip
                  key={minutes}
                  label={t("nutrition.aiMenu.minutes", { minutes })}
                  onPress={() => setMaxTime(minutes)}
                  selected={maxTime === minutes}
                  testID={`meal-time-${minutes}`}
                />
              ))}
            </View>

            {/*
              The preparation time of the user.
            */}
            <View style={styles.inputRow}>
              <AivoInput
                accessibilityLabel={t("nutrition.aiMenu.customTime")}
                keyboardType="number-pad"
                onChangeText={setTimeInput}
                onSubmitEditing={() => applyTime()}
                placeholder={t("nutrition.aiMenu.customTimePlaceholder")}
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                style={[
                  styles.input,
                  {
                    color: colors.ink,
                    backgroundColor: colors.surfaceLow,
                    borderColor: colors.line,
                  },
                ]}
                testID="meal-time-input"
                value={timeInput}
              />

              <Pressable
                accessibilityRole="button"
                onPress={() => applyTime()}
                style={({ pressed }) => [
                  styles.apply,
                  { backgroundColor: colors.brandSurface },
                  pressed ? styles.pressed : null,
                ]}
                testID="meal-time-apply"
              >
                <AivoText style={[styles.applyText, { color: colors.onBrand }]}>
                  {t("nutrition.aiMenu.applyTime")}
                </AivoText>
              </Pressable>
            </View>

            {timeError ? (
              <AivoText style={[styles.error, { color: colors.danger }]}>
                {timeError}
              </AivoText>
            ) : null}

            {/*
              The meal the dishes of today are for. The menu covers the whole
              day, so it does not read this choice.
            */}
            <AivoText style={[styles.label, { color: colors.muted }]}>
              {t("nutrition.meal").toUpperCase()}
            </AivoText>

            <View style={styles.chipRow}>
              {MEAL_SLOTS.map((slot) => (
                <MealsChip
                  key={slot}
                  label={mealTypes[slot]}
                  onPress={() => setMealType(slot)}
                  selected={mealType === slot}
                  testID={`meal-slot-${slot.toLowerCase()}`}
                />
              ))}
            </View>
          </MealsCard>
        ) : null}

        {/*
          What is left of the day, above the dishes that fill it. The share
          of the target that was reached comes from the dashboard of the
          server, so the banner and the Home page can never disagree.
        */}
        {view === "today" && remaining ? (
          <MealsRow testID="meal-remaining">
            <View style={styles.bannerRow}>
              <View style={styles.bannerText}>
                <AivoText style={[styles.remaining, { color: colors.brand }]}>
                  {t("nutrition.aiMenu.remaining", {
                    calories: formatNumber(locale, remaining.calories),
                    protein: formatNumber(locale, remaining.protein),
                  })}
                </AivoText>

                {summary.calorieProgress === null ? null : (
                  <AivoText style={[styles.bannerPercent, { color: colors.muted }]}>
                    {t("nutrition.aiMenu.remainingPercent", {
                      percent: Math.round(summary.calorieProgress * 100),
                    })}
                  </AivoText>
                )}
              </View>

              {summary.calorieProgress === null ? null : (
                <View
                  accessibilityRole="progressbar"
                  accessibilityValue={{
                    min: 0,
                    max: 100,
                    now: Math.round(summary.calorieProgress * 100),
                  }}
                  style={[styles.bannerTrack, { backgroundColor: colors.surfaceLowest }]}
                >
                  <View
                    style={[
                      styles.bannerFill,
                      {
                        backgroundColor: colors.brandSurface,
                        width: `${Math.min(100, Math.round(summary.calorieProgress * 100))}%`,
                      },
                    ]}
                  />
                </View>
              )}
            </View>
          </MealsRow>
        ) : null}

        {/*
          The quick filters of the dishes. A filter only narrows what the
          user reads, so the order the server chose never changes.
        */}
        {view === "today" && recommendations.length > 0 ? (
          <View style={styles.filterRow}>
            {FILTERS.map((entry) => (
              <MealsChip
                key={entry.id}
                label={t(entry.label)}
                onPress={() => setFilter(entry.id)}
                selected={filter === entry.id}
                testID={`meal-filter-${entry.id}`}
              />
            ))}
          </View>
        ) : null}

        {view !== "today" ? null : isFinding ? (
          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {t("nutrition.aiMenu.finding")}
          </AivoText>
        ) : hasError && recommendations.length === 0 ? (
          <ErrorState
            onRetry={() => void find()}
            retryLabel={t("common.tryAgain")}
            testID="meal-recommendation-error"
            title={t("nutrition.aiMenu.failed")}
          />
        ) : recommendations.length === 0 ? (
          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {t("nutrition.aiMenu.empty")}
          </AivoText>
        ) : (
          visibleRecommendations.map((recommendation) => {
            const isChosen = chosen.includes(recommendation.id);

            return (
              <MealsCard
                key={recommendation.id}
                testID={`meal-recommendation-${recommendation.id}`}
              >
                <View style={styles.cardHeader}>
                  {/*
                    The picture of the dish: it comes from the catalog of the
                    library and it is `null` while the dish has none, so the
                    placeholder shows instead of a broken image.
                  */}
                  <MealImage
                    image={recommendation.image}
                    testID={`meal-recommendation-image-${recommendation.id}`}
                  />

                  <View style={styles.cardText}>
                    <AivoText style={[styles.name, { color: colors.ink }]}>
                      {recommendation.name}
                    </AivoText>
                    <AivoText style={[styles.meta, { color: colors.muted }]}>
                      {formatNumber(locale, recommendation.nutrition.calories)} kcal
                      · {formatNumber(locale, recommendation.nutrition.protein)}g
                      protein ·{" "}
                      {t("common.minutesShort", {
                        minutes: formatNumber(locale, recommendation.prepMinutes),
                      })}
                    </AivoText>
                  </View>

                  {recommendation.price ? (
                    <AivoText style={[styles.price, { color: colors.brand }]}>
                      {formatNumber(locale, recommendation.price.amount)} ₫
                    </AivoText>
                  ) : null}
                </View>

                {/*
                  The two macros that the calories do not tell on their own.
                */}
                <View style={styles.macroRow}>
                  <View
                    style={[styles.macro, { backgroundColor: colors.surfaceLow }]}
                  >
                    <AivoText style={[styles.macroText, { color: colors.muted }]}>
                      {t("nutrition.aiMenu.carbAmount", {
                        grams: formatNumber(
                          locale,
                          recommendation.nutrition.carbohydrates,
                        ),
                      })}
                    </AivoText>
                  </View>

                  <View
                    style={[styles.macro, { backgroundColor: colors.surfaceLow }]}
                  >
                    <AivoText style={[styles.macroText, { color: colors.muted }]}>
                      {t("nutrition.aiMenu.fatAmount", {
                        grams: formatNumber(locale, recommendation.nutrition.fat),
                      })}
                    </AivoText>
                  </View>
                </View>

                {/*
                  The reasons tell the user why the dish fits the goal, so the
                  suggestion never reads as an arbitrary dish.
                */}
                <AivoText style={[styles.label, { color: colors.brand }]}>
                  {t("nutrition.aiMenu.matchesGoal").toUpperCase()}
                </AivoText>

                <View style={styles.reasonRow}>
                  {recommendation.reasons.map((reason) => (
                    <View
                      key={reason}
                      style={[styles.reason, { backgroundColor: colors.surfaceLow }]}
                    >
                      <AivoText style={[styles.reasonText, { color: colors.brand }]}>
                        {reasons[reason]}
                      </AivoText>
                    </View>
                  ))}
                </View>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => void choose(recommendation)}
                  style={({ pressed }) => [
                    styles.choose,
                    { borderColor: colors.brand },
                    isChosen
                      ? { backgroundColor: colors.brandSurface }
                      : null,
                    pressed ? styles.pressed : null,
                  ]}
                  testID={`meal-recommendation-choose-${recommendation.id}`}
                >
                  <AivoText
                    style={[
                      styles.chooseText,
                      { color: isChosen ? colors.onBrand : colors.brand },
                    ]}
                  >
                    {isChosen
                      ? t("nutrition.aiMenu.addedToMenu")
                      : t("nutrition.aiMenu.chooseMeal")}
                  </AivoText>
                </Pressable>
              </MealsCard>
            );
          })
        )}

        {/*
          The menu of the day that matches the goal, built with the same
          constraints. It belongs to the setup of the meals.
        */}
        {view === "setup" ? (
          <MealsCard testID="meal-menu-panel">
            <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
              {t("nutrition.aiMenu.menuTitle")}
            </AivoText>

            {menu ? (
              (menu.days[0]?.meals ?? []).map((meal) => (
                <MealsRow
                  key={meal.id}
                  testID={`meal-menu-item-${meal.id}`}
                >
                  <AivoText style={[styles.slot, { color: colors.brand }]}>
                    {mealTypes[meal.mealType]}
                  </AivoText>

                  <AivoText style={[styles.name, { color: colors.ink }]}>
                    {meal.name}
                  </AivoText>
                  <AivoText style={[styles.meta, { color: colors.muted }]}>
                    {formatNumber(locale, meal.nutrition.calories)} kcal ·{" "}
                    {formatNumber(locale, meal.nutrition.protein)}g protein
                  </AivoText>
                </MealsRow>
              ))
            ) : (
              <AivoText style={[styles.muted, { color: colors.muted }]}>
                {t("nutrition.aiMenu.menuEmpty")}
              </AivoText>
            )}

            <Pressable
              accessibilityRole="button"
              disabled={isBuilding}
              onPress={() => void buildMenu()}
              style={({ pressed }) => [
                styles.build,
                { backgroundColor: colors.brandSurface },
                isBuilding ? styles.disabled : null,
                pressed ? styles.pressed : null,
              ]}
              testID="meal-menu-build"
            >
              <AivoText style={[styles.buildText, { color: colors.onBrand }]}>
                {isBuilding
                  ? t("nutrition.aiMenu.buildingMenu")
                  : t("nutrition.aiMenu.buildMenu")}
              </AivoText>
            </Pressable>
          </MealsCard>
        ) : null}

        {message ? (
          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {message}
          </AivoText>
        ) : null}
      </ViewFade>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: MealsSpacing.lg,
  },
  eyebrow: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
  },
  label: {
    ...Typography.caption,
    fontWeight: "700",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: MealsSpacing.sm,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: MealsSpacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: MealsSpacing.md,
    borderRadius: MealsRadius.chip,
    borderWidth: 1,
    ...Typography.body,
  },
  apply: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: MealsSpacing.md,
    borderRadius: MealsRadius.chip,
  },
  applyText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  error: {
    ...Typography.small,
    fontWeight: "600",
  },
  remaining: {
    ...Typography.small,
    fontWeight: "700",
  },
  bannerRow: {
    gap: MealsSpacing.sm,
  },
  bannerText: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: MealsSpacing.sm,
  },
  bannerPercent: {
    ...Typography.caption,
    fontWeight: "700",
  },
  bannerTrack: {
    height: 6,
    borderRadius: MealsRadius.pill,
    overflow: "hidden",
  },
  bannerFill: {
    height: "100%",
    borderRadius: MealsRadius.pill,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: MealsSpacing.sm,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: MealsSpacing.md,
  },
  cardText: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...Typography.subheading,
    fontWeight: "700",
  },
  meta: {
    ...Typography.small,
  },
  price: {
    ...Typography.small,
    fontWeight: "700",
  },
  macroRow: {
    flexDirection: "row",
    gap: MealsSpacing.sm,
  },
  macro: {
    paddingHorizontal: MealsSpacing.sm,
    paddingVertical: 4,
    borderRadius: MealsRadius.chip,
  },
  macroText: {
    ...Typography.caption,
  },
  reasonRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: MealsSpacing.sm,
  },
  reason: {
    borderRadius: MealsRadius.pill,
    paddingHorizontal: MealsSpacing.md,
    paddingVertical: 6,
  },
  reasonText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  choose: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: MealsRadius.pill,
    borderWidth: 1,
  },
  chooseText: {
    ...Typography.small,
    fontWeight: "700",
  },
  slot: {
    ...Typography.caption,
    fontWeight: "700",
  },
  build: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: MealsRadius.chip,
  },
  buildText: {
    ...Typography.body,
    fontWeight: "700",
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.7,
  },
  muted: {
    ...Typography.small,
  },
});
