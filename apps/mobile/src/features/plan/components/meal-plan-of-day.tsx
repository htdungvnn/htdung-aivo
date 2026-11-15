import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { formatNumber } from "@aivo/i18n";
import type { MealPlan } from "@aivo/types";
import { mealTypeLabels } from "@aivo/nutrition-content";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { listMealPlans } from "@/features/nutrition/api";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The meal plan of the day.
 *
 * The block shows the meals the server planned for the day. The plan is built
 * from the profile and the targets of the user, so the block only renders it.
 *
 * The block never picks a dish and never calculates a calorie: every value
 * comes from the server.
 */
export function MealPlanOfDay() {
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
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
      <Panel testID="plan-meal-plan">
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("plan.today.loading")}
        </AivoText>
      </Panel>
    );
  }

  if (hasError && !plan) {
    return (
      <Panel testID="plan-meal-plan">
        <ErrorState
          onRetry={() => setReloadToken((token) => token + 1)}
          retryLabel={t("common.tryAgain")}
          testID="plan-meal-plan-error"
          title={t("plan.today.failed")}
        />
      </Panel>
    );
  }

  const today = plan?.days[0] ?? null;

  if (!today) {
    return null;
  }

  return (
    <Panel testID="plan-meal-plan">
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
        {t("nutrition.aiMenu.menuTitle")}
      </AivoText>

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
                {formatNumber(locale, meal.nutrition.calories)} kcal ·{" "}
                {formatNumber(locale, meal.nutrition.protein)}g protein
              </AivoText>
            </View>
          </View>
        ))}
      </View>

      <AivoText style={[styles.meta, { color: colors.muted }]}>
        {formatNumber(locale, today.nutrition.calories)} kcal ·{" "}
        {formatNumber(locale, today.estimatedCost)} ₫
      </AivoText>
    </Panel>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
  },
  list: {
    gap: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  slot: {
    ...Typography.caption,
    fontWeight: "700",
    width: 76,
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...Typography.body,
    fontWeight: "600",
  },
  meta: {
    ...Typography.caption,
  },
  muted: {
    ...Typography.small,
  },
});
