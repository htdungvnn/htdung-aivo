import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import type { CoachRecommendation } from "@aivo/types";
import { copyText, type TranslationKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { ForestRadius, ForestSpacing } from "@/constants/forest-scale";
import { useForestColors } from "@/hooks/use-forest-colors";
import { useLocale } from "@/features/settings/locale-provider";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useFailureMessage } from "@/features/settings/use-failure-message";

import { getRecommendations } from "../api";

/**
 * The suggestions of the coach.
 *
 * The suggestions are written by the deterministic rules of the server, so
 * the client never decides which exercise the user should do next: it reads
 * the list and the words of the language of the reader.
 *
 * A suggestion of an exercise opens the session of that exercise, so the
 * suggestion is an action and not only a sentence.
 */
export function CoachSuggestions({
  testID,
}: {
  testID?: string;
}) {
  const colors = useForestColors();
  const router = useRouter();
  const { getToken } = useAuth();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [recommendations, setRecommendations] = useState<CoachRecommendation[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      setIsLoading(false);

      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const list = await getRecommendations(token);

      setRecommendations(list.recommendations);
    } catch (caught) {
      setErrorMessage(failureMessage(caught, "coach.loadFailed"));
    } finally {
      setIsLoading(false);
    }
  }, [getToken, failureMessage]);

  useEffect(() => {
    // The load is kicked off from the effect on purpose: the screen reads the
    // suggestions when it appears. The timer keeps the state change out of
    // the body of the effect, so the render never cascades.
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load]);

  if (isLoading) {
    return (
      <View style={styles.loading} testID={testID ? `${testID}-loading` : undefined}>
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }

  if (errorMessage) {
    return (
      <View
        style={[styles.notice, { backgroundColor: colors.surface, borderColor: colors.line }]}
        testID={testID ? `${testID}-error` : undefined}
      >
        <Ionicons color={colors.muted} name="cloud-offline-outline" size={18} />
        <AivoText style={[styles.noticeText, { color: colors.muted }]}>
          {errorMessage}
        </AivoText>
      </View>
    );
  }

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <View style={styles.root} testID={testID}>
      <View style={styles.header}>
        <AivoText style={[styles.title, { color: colors.ink }]}>
          {t("plan.workout.suggestions", { count: recommendations.length })}
        </AivoText>

        <AivoText style={[styles.hint, { color: colors.brand }]}>
          {t("plan.workout.suggestionsHint")}
        </AivoText>
      </View>

      {recommendations.slice(0, 4).map((recommendation) => (
        <Pressable
          key={recommendation.id}
          onPress={() => {
            const exerciseId = recommendation.payload?.exerciseId;

            if (
              recommendation.type === "EXERCISE" &&
              typeof exerciseId === "string"
            ) {
              router.push({
                pathname: "/plan/workout/session",
                params: { exercise: exerciseId },
              });
            }
          }}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.line },
            pressed ? styles.pressed : null,
          ]}
          testID={`coach-suggestion-${recommendation.id}`}
        >
          <View
            style={[styles.icon, { backgroundColor: colors.surfaceLow }]}
          >
            <Ionicons
              color={colors.brand}
              name={iconFor(recommendation.type)}
              size={18}
            />
          </View>

          <View style={styles.body}>
            <View style={styles.titleRow}>
              <AivoText style={[styles.cardTitle, { color: colors.ink }]}>
                {copyText(locale, recommendation.title)}
              </AivoText>

              {/*
                The meta of the suggestion.

                The meta is the number the user plans with: the length of the
                exercise or the protein that is still missing. The payload of
                the recommendation carries it.
              */}
              {metaFor(recommendation, t) ? (
                <AivoText style={[styles.meta, { color: colors.brand }]}>
                  {metaFor(recommendation, t)}
                </AivoText>
              ) : null}
            </View>

            <AivoText style={[styles.cardReason, { color: colors.muted }]}>
              {copyText(locale, recommendation.reason)}
            </AivoText>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

/**
 * The meta of a suggestion.
 *
 * The meta is the number the user plans with: the length of the exercise or
 * the amount of protein that is still missing. The payload of the
 * recommendation carries it, and a recommendation without a payload simply
 * has no meta.
 */
function metaFor(
  recommendation: CoachRecommendation,
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string,
): string {
  const payload = recommendation.payload;

  if (!payload) {
    return "";
  }

  const minutes = payload.durationMinutes;

  if (typeof minutes === "number") {
    return t("plan.workout.duration", { minutes });
  }

  const grams = payload.remainingProteinGrams;

  if (typeof grams === "number") {
    return t("plan.meal.protein", { protein: grams });
  }

  return "";
}

/**
 * The icon of a suggestion.
 */
function iconFor(
  type: CoachRecommendation["type"],
): keyof typeof Ionicons.glyphMap {
  switch (type) {
    case "EXERCISE":
      return "barbell";
    case "RECOVERY":
    case "REST":
    case "MOBILITY":
      return "moon";
    case "MEAL":
      return "restaurant";
    case "PROTEIN":
      return "nutrition";
    case "CALORIE":
      return "flame";
    case "INTENSITY":
      return "speedometer";
  }
}

const styles = StyleSheet.create({
  root: {
    gap: ForestSpacing.sm,
  },
  loading: {
    paddingVertical: ForestSpacing.lg,
    alignItems: "center",
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: ForestSpacing.sm,
    padding: ForestSpacing.md,
    borderRadius: ForestRadius.md,
    borderWidth: 1,
  },
  noticeText: {
    ...Typography.small,
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: ForestSpacing.sm,
  },
  title: {
    ...Typography.eyebrow,
    flexShrink: 1,
  },
  hint: {
    ...Typography.caption,
    fontWeight: "700",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: ForestSpacing.md,
    padding: ForestSpacing.lg,
    borderRadius: ForestRadius.md,
    borderWidth: 1,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: ForestRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    gap: ForestSpacing.xs,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: ForestSpacing.sm,
  },
  cardTitle: {
    ...Typography.body,
    fontWeight: "700",
    flexShrink: 1,
  },
  meta: {
    ...Typography.caption,
    fontWeight: "700",
  },
  cardReason: {
    ...Typography.small,
  },
  pressed: {
    opacity: 0.7,
  },
});
