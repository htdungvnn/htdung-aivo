import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { formatNumber } from "@aivo/i18n";
import type { MealPlan } from "@aivo/types";
import { mealTypeLabels } from "@aivo/nutrition-content";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { Typography } from "@/constants/typography";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { listMealPlans } from "@/features/nutrition/api";
import { useLocale } from "@/features/settings/locale-provider";

import { PlanRadius, PlanSpacing } from "../scale";
import { usePlanColors } from "../theme";

/**
 * The meal plan of the day.
 *
 * The block shows the meals the server planned for the day. The plan is built
 * from the profile and the targets of the user, so the block only renders it.
 *
 * The card carries the badge of the AI on its title, because the menu is a
 * suggestion of AIVO and not a list the user wrote.
 *
 * The block never picks a dish and never calculates a calorie: every value
 * comes from the server.
 */
export function MealPlanOfDay() {
  const { locale, t } = useLocale();
  const colors = usePlanColors();
  const { getToken } = useAuth();

  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const load = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      setIsLoading(false);
      setHasError(true);

      return;
    }

    setIsLoading(true);
    setHasError(false);

    try {
      const plans = await listMealPlans(token);

      setPlan(plans[0] ?? null);
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  const mealTypes = useMemo(() => mealTypeLabels(locale), [locale]);

  if (isLoading && !plan) {
    return (
      <View
        style={[styles.card, { backgroundColor: colors.surface }]}
        testID="plan-meal-plan"
      >
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("plan.today.loading")}
        </AivoText>
      </View>
    );
  }

  if (hasError && !plan) {
    return (
      <View
        style={[styles.card, { backgroundColor: colors.surface }]}
        testID="plan-meal-plan"
      >
        <ErrorState
          onRetry={() => setReloadToken((token) => token + 1)}
          retryLabel={t("common.tryAgain")}
          testID="plan-meal-plan-error"
          title={t("plan.today.failed")}
        />
      </View>
    );
  }

  const today = plan?.days[0] ?? null;

  if (!today) {
    return null;
  }

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }]}
      testID="plan-meal-plan"
    >
      <View style={[styles.header, { borderBottomColor: colors.line }]}>
        <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
          {t("nutrition.aiMenu.menuTitle")}
        </AivoText>

        <View
          style={[styles.badge, { borderColor: colors.line }]}
          testID="plan-meal-plan-badge"
        >
          <AivoText style={[styles.badgeText, { color: colors.brand }]}>
            {t("plan.meal.aiBadge")}
          </AivoText>
        </View>
      </View>

      <View style={styles.list}>
        {today.meals.map((meal) => (
          <View
            key={meal.id}
            style={[styles.row, { borderTopColor: colors.line }]}
            testID={`plan-meal-plan-item-${meal.id}`}
          >
            <AivoText style={[styles.slot, { color: colors.brand }]}>
              {mealTypes[meal.mealType]}
            </AivoText>

            <View style={styles.rowBody}>
              <AivoText style={[styles.name, { color: colors.ink }]}>
                {meal.name}
              </AivoText>
              <AivoText style={[styles.meta, { color: colors.muted }]}>
                {t("plan.meal.calories", {
                  calories: formatNumber(locale, meal.nutrition.calories),
                })}{" "}
                ·{" "}
                {t("plan.meal.protein", {
                  protein: formatNumber(locale, meal.nutrition.protein),
                })}
              </AivoText>
            </View>
          </View>
        ))}
      </View>

      <View style={[styles.total, { borderTopColor: colors.line }]}>
        <AivoText style={[styles.totalLabel, { color: colors.muted }]}>
          {t("plan.meal.total")}
        </AivoText>

        <AivoText style={[styles.totalValue, { color: colors.brand }]}>
          {t("plan.meal.calories", {
            calories: formatNumber(locale, today.nutrition.calories),
          })}
          {" · "}
          {formatNumber(locale, today.estimatedCost)} ₫
        </AivoText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: PlanRadius.card,
    padding: PlanSpacing.lg,
    gap: PlanSpacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: PlanSpacing.sm,
    paddingBottom: PlanSpacing.sm,
    borderBottomWidth: 1,
  },
  eyebrow: {
    ...Typography.eyebrow,
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: PlanSpacing.sm,
    paddingVertical: 2,
    borderRadius: PlanRadius.pill,
    borderWidth: 1,
  },
  badgeText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  list: {
    gap: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingTop: PlanSpacing.md,
    borderTopWidth: 1,
  },
  slot: {
    ...Typography.caption,
    fontWeight: "700",
    width: 76,
  },
  rowBody: {
    flex: 1,
    alignItems: "flex-end",
    gap: 2,
  },
  name: {
    ...Typography.body,
    fontWeight: "600",
  },
  meta: {
    ...Typography.caption,
  },
  total: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: PlanSpacing.sm,
    paddingTop: PlanSpacing.md,
    borderTopWidth: 1,
  },
  totalLabel: {
    ...Typography.caption,
    fontWeight: "600",
  },
  totalValue: {
    ...Typography.caption,
    fontWeight: "700",
  },
  muted: {
    ...Typography.small,
  },
});
