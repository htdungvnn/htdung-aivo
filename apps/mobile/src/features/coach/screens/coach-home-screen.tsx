import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import type { BodyState, CoachRecommendation } from "@aivo/types";
import { copyText, vi, type TranslationKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { Button, type ButtonPalette } from "@/components/button";
import { Typography } from "@/constants/typography";
import { ForestRadius, ForestSpacing } from "@/constants/forest-scale";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useForestColors, type ForestColorRoles } from "@/hooks/use-forest-colors";
import { useLocale } from "@/features/settings/locale-provider";
import { getBodyState, getRecommendations } from "../api";

/**
 * The workout view of the Plan.
 *
 * The view answers two questions before the user starts a session: how ready
 * are they, and what did they do last time. Everything else is one tap away.
 *
 * The view is the "Tập luyện" tab of the Plan page, next to the plan of the
 * day, so it carries no scroll view and no header of its own: the page does.
 */
export function CoachHomeContent() {
  const colors = useForestColors();
  const router = useRouter();
  const { getToken } = useAuth();
  const { locale, t } = useLocale();

  const [bodyState, setBodyState] = useState<BodyState | null>(null);
  const [recommendations, setRecommendations] = useState<CoachRecommendation[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      setIsLoading(false);

      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const [state, list] = await Promise.all([
        getBodyState(token),
        getRecommendations(token),
      ]);

      setBodyState(state.bodyState);
      setRecommendations(list.recommendations);
    } catch {
      setError(t("coach.loadFailed"));
    } finally {
      setIsLoading(false);
    }
  }, [getToken, t]);

  useEffect(() => {
    // The load is kicked off from the effect on purpose: the screen reads the
    // state of the coach when it appears.
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load]);

  return (
    <View style={styles.content} testID="coach-home">
      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : (
        <>
          {error ? (
            <View
              style={[
                styles.notice,
                {
                  backgroundColor: colors.surfaceLow,
                  borderColor: colors.line,
                },
              ]}
            >
              <Ionicons name="cloud-offline" size={20} color={colors.muted} />
              <AivoText style={[styles.noticeText, { color: colors.muted }]}>
                {error}
              </AivoText>
            </View>
          ) : null}

          <ReadinessCard bodyState={bodyState} />

          {/*
            The one action of the view wears the solid green of the brand,
            so the user always knows where the session starts.
          */}
          <Button
            icon={<Ionicons name="play" size={20} color={colors.onBrand} />}
            label={t("mobile.coach.startSession")}
            onPress={() => router.push("/plan/workout/exercise")}
            palette={buttonPalette(colors)}
            size="lg"
            testID="coach-start-session"
            variant="accent"
          />

          <Pressable
            accessibilityLabel={t("coach.session.a11y.openDetail")}
            accessibilityRole="button"
            onPress={() => router.push("/plan/workout/history")}
            style={({ pressed }) => [
              styles.historyLink,
              { backgroundColor: colors.surface, borderColor: colors.line },
              pressed ? styles.pressed : null,
            ]}
            testID="coach-session-history-link"
          >
            <View
              style={[
                styles.historyIcon,
                {
                  backgroundColor: colors.surfaceLow,
                  borderColor: colors.line,
                },
              ]}
            >
              <Ionicons color={colors.brand} name="time-outline" size={18} />
            </View>

            <AivoText style={[styles.historyLabel, { color: colors.ink }]}>
              {t("coach.session.historyTitle")}
            </AivoText>

            <Ionicons color={colors.muted} name="chevron-forward" size={18} />
          </Pressable>

          {recommendations.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <AivoText style={[styles.sectionTitle, { color: colors.ink }]}>
                  {t("plan.workout.suggestions", {
                    count: recommendations.length,
                  })}
                </AivoText>

                <AivoText style={[styles.sectionHint, { color: colors.brand }]}>
                  {t("plan.workout.suggestionsHint")}
                </AivoText>
              </View>

              {recommendations.slice(0, 4).map((recommendation) => (
                <View
                  key={recommendation.id}
                  style={[
                    styles.recommendation,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.line,
                    },
                  ]}
                  testID={`coach-recommendation-${recommendation.id}`}
                >
                  <View
                    style={[
                      styles.recommendationIcon,
                      {
                        backgroundColor: colors.surfaceLow,
                        borderColor: colors.line,
                      },
                    ]}
                  >
                    <Ionicons
                      name={iconFor(recommendation.type)}
                      size={20}
                      color={colors.brand}
                    />
                  </View>

                  <View style={styles.recommendationBody}>
                    <View style={styles.recommendationTitleRow}>
                      <AivoText
                        style={[
                          styles.recommendationTitle,
                          { color: colors.ink },
                        ]}
                      >
                        {copyText(locale, recommendation.title)}
                      </AivoText>

                      <AivoText
                        style={[
                          styles.recommendationMeta,
                          { color: colors.brand },
                        ]}
                      >
                        {metaFor(recommendation, t)}
                      </AivoText>
                    </View>

                    <AivoText
                      style={[
                        styles.recommendationReason,
                        { color: colors.muted },
                      ]}
                    >
                      {copyText(locale, recommendation.reason)}
                    </AivoText>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {/*
              The tip closes the view: it tells the user that the session
              adapts itself to the state of the body, so the load of the day
              is never a surprise.
            */}
          <View
            style={[
              styles.tip,
              { backgroundColor: colors.surface, borderColor: colors.line },
            ]}
            testID="coach-tip"
          >
            <View
              style={[
                styles.tipIcon,
                {
                  backgroundColor: colors.surfaceLow,
                  borderColor: colors.line,
                },
              ]}
            >
              <Ionicons color={colors.brand} name="sparkles" size={18} />
            </View>

            <AivoText style={[styles.tipText, { color: colors.muted }]}>
              {t("plan.workout.tip")}
            </AivoText>
          </View>
        </>
      )}
    </View>
  );
}

/**
 * The colors of the button of the session.
 *
 * The view lives inside the forest field of the Plan page, so the one action
 * wears the solid green of the brand and the ink of the brand. The loud block
 * of the theme of the app belongs to another screen.
 */
function buttonPalette(colors: ForestColorRoles): ButtonPalette {
  return {
    onBrandSurface: colors.onBrand,
    brandSurface: colors.brandSurface,
    accent: colors.brandSurface,
    accentInk: colors.onBrand,
    ink: colors.ink,
    brand: colors.brand,
    surface: colors.surface,
    line: colors.line,
  };
}

/**
 * The meta of a recommendation.
 *
 * The meta is the number the user plans with: the length of the exercise or
 * the amount of protein that is still missing. The payload of the
 * recommendation carries it, and a recommendation without a payload simply
 * has no meta.
 *
 * The number is rendered by the dictionary, so the two languages write it
 * the same way.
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
 * The readiness card of the coach home.
 */
function ReadinessCard({ bodyState }: { bodyState: BodyState | null }) {
  const colors = useForestColors();
  const { locale, t } = useLocale();

  if (!bodyState) {
    return (
      <View
        style={[
          styles.readiness,
          { backgroundColor: colors.surface, borderColor: colors.line },
        ]}
      >
        <AivoText style={[styles.readinessTitle, { color: colors.ink }]}>
          {t("coach.bodyState")}
        </AivoText>
        <AivoText style={[styles.readinessBody, { color: colors.muted }]}>
          {t("coach.noBodyState")}
        </AivoText>
      </View>
    );
  }

  const label = t(`coach.readiness.${bodyState.readiness}`);

  /**
   * The color of the badge of the readiness.
   *
   * The badge never wears the accent: the accent marks the one action of the
   * screen, which is the button that starts the session.
   */
  const badgeColor =
    bodyState.readiness === "READY" || bodyState.readiness === "MOSTLY_READY"
      ? colors.brand
      : colors.danger;

  return (
    <View
      style={[
        styles.readiness,
        { backgroundColor: colors.surface, borderColor: colors.line },
      ]}
    >
      <View style={styles.readinessHeader}>
        <View style={styles.readinessTitleRow}>
          {/*
            The dot is the pulse of the state: it is the sign that the state
            was read just now and not a day ago.
          */}
          <View
            style={[styles.pulse, { backgroundColor: badgeColor }]}
            testID="coach-body-state-pulse"
          />

          <AivoText style={[styles.readinessTitle, { color: colors.ink }]}>
            {t("coach.bodyState")}
          </AivoText>
        </View>

        <View
          style={[
            styles.readinessBadge,
            { backgroundColor: colors.surfaceLow },
          ]}
        >
          <AivoText style={[styles.readinessBadgeText, { color: badgeColor }]}>
            {label}
          </AivoText>
        </View>
      </View>

      <AivoText style={[styles.readinessBody, { color: colors.muted }]}>
        {copyText(locale, bodyState.message) || t("coach.noBodyState")}
      </AivoText>

      {bodyState.factors.length > 0 ? (
        <View style={styles.factorRow}>
          {bodyState.factors.slice(0, 3).map((factor) => (
            <View
              key={factor}
              style={[styles.factor, { backgroundColor: colors.surfaceLow }]}
            >
              <AivoText style={[styles.factorText, { color: colors.muted }]}>
                {factorLabel(factor, t)}
              </AivoText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * The label of a factor of the state.
 *
 * The factor is an id of the domain, so the app owns its words and the two
 * languages stay in the dictionary of AIVO.
 */
function factorLabel(
  factor: string,
  t: (key: TranslationKey) => string,
): string {
  const key = `coach.factor.${factor}` as TranslationKey;

  if (key in vi) {
    return t(key);
  }

  return factor;
}

/**
 * The icon of a recommendation.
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
      return "egg";
    case "CALORIE":
      return "flame";
    case "INTENSITY":
      return "speedometer";
  }
}

const styles = StyleSheet.create({
  // The page around the view carries the padding and the safe area.
  content: {
    gap: ForestSpacing.lg,
  },
  loading: {
    paddingVertical: ForestSpacing.xxl,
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
  readiness: {
    padding: ForestSpacing.lg,
    borderRadius: ForestRadius.lg,
    borderWidth: 1,
    gap: ForestSpacing.sm,
  },
  readinessHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: ForestSpacing.md,
  },
  readinessTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: ForestSpacing.sm,
    flexShrink: 1,
  },
  pulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  readinessTitle: {
    ...Typography.eyebrow,
    flexShrink: 1,
  },
  readinessBadge: {
    paddingHorizontal: ForestSpacing.md,
    paddingVertical: ForestSpacing.xs,
    borderRadius: ForestRadius.pill,
  },
  readinessBadgeText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  readinessBody: {
    ...Typography.small,
  },
  factorRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: ForestSpacing.sm,
    marginTop: ForestSpacing.xs,
  },
  factor: {
    paddingHorizontal: ForestSpacing.md,
    paddingVertical: ForestSpacing.xs,
    borderRadius: ForestRadius.pill,
  },
  factorText: {
    ...Typography.caption,
  },
  historyLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: ForestSpacing.md,
    minHeight: 52,
    padding: ForestSpacing.md,
    borderRadius: ForestRadius.md,
    borderWidth: 1,
  },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: ForestRadius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  historyLabel: {
    ...Typography.body,
    fontWeight: "600",
    flex: 1,
  },
  pressed: {
    opacity: 0.6,
  },
  section: {
    gap: ForestSpacing.md,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: ForestSpacing.sm,
  },
  sectionTitle: {
    ...Typography.eyebrow,
    flexShrink: 1,
  },
  sectionHint: {
    ...Typography.caption,
    fontWeight: "600",
  },
  recommendation: {
    flexDirection: "row",
    gap: ForestSpacing.md,
    padding: ForestSpacing.lg,
    borderRadius: ForestRadius.md,
    borderWidth: 1,
  },
  recommendationIcon: {
    width: 40,
    height: 40,
    borderRadius: ForestRadius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  recommendationBody: {
    flex: 1,
    gap: ForestSpacing.xs,
  },
  recommendationTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: ForestSpacing.sm,
  },
  recommendationTitle: {
    ...Typography.body,
    fontWeight: "700",
    flexShrink: 1,
  },
  recommendationMeta: {
    ...Typography.caption,
    fontWeight: "700",
  },
  recommendationReason: {
    ...Typography.small,
  },
  tip: {
    flexDirection: "row",
    alignItems: "center",
    gap: ForestSpacing.md,
    padding: ForestSpacing.lg,
    borderRadius: ForestRadius.md,
    borderWidth: 1,
  },
  tipIcon: {
    width: 36,
    height: 36,
    borderRadius: ForestRadius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tipText: {
    ...Typography.small,
    flex: 1,
  },
});
