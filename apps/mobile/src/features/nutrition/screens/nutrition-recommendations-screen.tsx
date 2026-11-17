import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatNumber } from "@aivo/i18n";
import type {
  MealRecommendation,
  MealType,
  RecommendationNoticeCode,
} from "@aivo/types";
import {
  MEAL_BY_ID,
  mealTypeLabels,
  recommendationReasonLabels,
} from "@aivo/nutrition-content";

import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { FinishSetupPrompt } from "@/features/onboarding/components/finish-setup-prompt";
import { useLocale } from "@/features/settings/locale-provider";
import { FeaturePaywall } from "@/features/billing/components/feature-paywall";
import { usePaywall } from "@/features/billing/hooks/use-paywall";
import { useFailureMessage } from "@/features/settings/use-failure-message";

import { useAuth } from "../../auth/hooks/use-auth";
import { createMeal, getRecommendations } from "../api";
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
 * The notice of a recommendation without a match.
 *
 * The server sends a stable code, the client renders the sentence. An unknown
 * code falls back to the generic notice, so the screen never renders a code.
 */
function noticeMessage(
  t: (key: "nutrition.noMatchWithBudget" | "nutrition.noMatchWithTime" | "nutrition.noMatch") => string,
  notice: RecommendationNoticeCode | null,
): string | null {
  switch (notice) {
    case "NO_MATCH_WITH_BUDGET":
      return t("nutrition.noMatchWithBudget");
    case "NO_MATCH_WITH_TIME":
      return t("nutrition.noMatchWithTime");
    case "NO_MATCH":
      return t("nutrition.noMatch");
    default:
      return null;
  }
}

/**
 * The recommendation screen of the mobile app.
 *
 * The server knows the targets, the consumed nutrition and the preferences of
 * the user. The client only sends the filters the user chose.
 */
export function NutritionRecommendationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { locale, t } = useLocale();
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();
  // `read` is stable; the object of the hook is new on every render.
  const { reason: paywallReason, read: readPaywall } = usePaywall();

  const [mealType, setMealType] = useState<MealType>("LUNCH");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [remaining, setRemaining] = useState<{
    calories: number;
    protein: number;
  } | null>(null);
  const [recommendations, setRecommendations] = useState<MealRecommendation[]>(
    [],
  );
  const [notice, setNotice] = useState<RecommendationNoticeCode | null>(null);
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
        // A locked feature or an exhausted quota is a paywall, not an error.
        if (readPaywall(caught) === null) {
          setErrorMessage(failureMessage(caught, "nutrition.noMatch"));
        }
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
  }, [budgetAmount, getToken, mealType, failureMessage, readPaywall]);

  const log = useCallback(
    async (recommendation: MealRecommendation) => {
      const token = await getToken();
      if (!token) {
        return;
      }

      const curated = MEAL_BY_ID.get(recommendation.id);
      if (!curated) {
        setErrorMessage(t("nutrition.unavailableSuggestion"));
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
        router.dismissTo("/plan/nutrition");
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "nutrition.unableToLog"));
      }
    },
    [getToken, mealType, router, t, failureMessage],
  );

  const mealTypes = mealTypeLabels(locale);
  const reasons = recommendationReasonLabels(locale);
  const emptyNotice = useMemo(
    () => noticeMessage(t, notice),
    [notice, t],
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
      {/* A pushed screen always has a way back. */}
      <ScreenHeader
        eyebrow={t("nutrition.title")}
        title={t("nutrition.whatShouldIEat")}
      />

      {/* The recommendations need the nutrition target of the profile. */}
      <FinishSetupPrompt testID="recommendations-finish-setup" />

      <View style={styles.card}>
        <NutritionLabel>{t("nutrition.meal").toUpperCase()}</NutritionLabel>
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
                <AivoText
                  style={[styles.chipText, selected && styles.chipTextSelected]}
                >
                  {mealTypes[slot]}
                </AivoText>
              </Pressable>
            );
          })}
        </View>

        <NutritionLabel>{t("nutrition.budget").toUpperCase()}</NutritionLabel>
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
              <AivoText
                style={[
                  styles.presetText,
                  budgetAmount === preset && styles.chipTextSelected,
                ]}
              >
                {preset ? `${preset}k` : t("common.remove")}
              </AivoText>
            </Pressable>
          ))}
        </View>
      </View>

      {remaining ? (
        <View style={styles.remainingCard}>
          <NutritionLabel>{t("nutrition.leftForToday")}</NutritionLabel>
          <AivoText style={styles.remainingValue}>
            {formatNumber(locale, remaining.calories)} kcal
          </AivoText>
          <AivoText style={styles.remainingMeta}>
            {t("nutrition.proteinLeft", {
              protein: formatNumber(locale, remaining.protein),
            })}
          </AivoText>
        </View>
      ) : null}

      {isLoading ? (
        <AivoText style={styles.muted}>{t("nutrition.findingMatch")}</AivoText>
      ) : emptyNotice && recommendations.length === 0 ? (
        <AivoText style={styles.muted} testID="nutrition-recommendation-empty">
          {emptyNotice}
        </AivoText>
      ) : (
        recommendations.map((recommendation) => (
          <View
            key={recommendation.id}
            style={styles.card}
            testID={`nutrition-recommendation-${recommendation.id}`}
          >
            <View style={styles.recommendationHeader}>
              <View style={styles.recommendationText}>
                <AivoText style={styles.recommendationName}>
                  {recommendation.name}
                </AivoText>
                <AivoText style={styles.recommendationMeta}>
                  {formatNumber(locale, recommendation.nutrition.calories)} kcal
                  · {formatNumber(locale, recommendation.nutrition.protein)}g
                  protein ·{" "}
                  {t("common.minutesShort", {
                    minutes: formatNumber(locale, recommendation.prepMinutes),
                  })}
                </AivoText>
              </View>
              {recommendation.price ? (
                <AivoText style={styles.recommendationPrice}>
                  {formatNumber(locale, recommendation.price.amount)} ₫
                </AivoText>
              ) : null}
            </View>

            <View style={styles.reasonRow}>
              {recommendation.reasons.map((reason) => (
                <View key={reason} style={styles.reason}>
                  <AivoText style={styles.reasonText}>{reasons[reason]}</AivoText>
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
              <AivoText style={styles.outlineButtonText}>
                {t("nutrition.logThisMeal")}
              </AivoText>
            </Pressable>
          </View>
        ))
      )}

      <FeaturePaywall reason={paywallReason} testID="recommendations-paywall" />

      {errorMessage ? <NutritionError>{errorMessage}</NutritionError> : null}
    </ScrollView>
  );
}

/**
 * The styles of the recommendation screen.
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
        inputRow: {
          flexDirection: "row",
          gap: NutritionSpacing.sm,
        },
        preset: {
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.lg,
          borderRadius: NutritionRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
        },
        presetSelected: {
          borderColor: colors.brand,
          backgroundColor: colors.mist,
        },
        presetText: {
          color: colors.muted,
          fontSize: 15,
          fontWeight: "700",
        },
        remainingCard: {
          backgroundColor: colors.mist,
          borderRadius: NutritionRadius.xl,
          padding: NutritionSpacing.lg,
          gap: NutritionSpacing.xs,
        },
        remainingValue: {
          color: colors.brand,
          fontSize: 30,
          fontWeight: "800",
          letterSpacing: -1,
        },
        remainingMeta: {
          color: colors.brand,
          fontSize: 14,
          opacity: 0.8,
        },
        muted: {
          color: colors.muted,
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
          color: colors.ink,
          fontSize: 17,
          fontWeight: "800",
        },
        recommendationMeta: {
          color: colors.muted,
          fontSize: 14,
        },
        recommendationPrice: {
          color: colors.ink,
          fontSize: 14,
          fontWeight: "700",
        },
        reasonRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: NutritionSpacing.sm,
        },
        reason: {
          backgroundColor: colors.mist,
          borderRadius: NutritionRadius.pill,
          paddingHorizontal: NutritionSpacing.md,
          paddingVertical: 6,
        },
        reasonText: {
          color: colors.brand,
          fontSize: 12,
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
        pressed: {
          opacity: 0.7,
        },
      }),
    [colors],
  );
}
