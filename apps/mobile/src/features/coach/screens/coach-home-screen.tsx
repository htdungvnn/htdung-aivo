import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import type { BodyState, CoachRecommendation } from "@aivo/types";
import { vi, type TranslationKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { ScreenHeader } from "@/components/screen-header";
import { Typography } from "@/constants/typography";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useLocale } from "@/features/settings/locale-provider";
import { getBodyState, getRecommendations } from "../api";
import { useCoachColors } from "../theme";
import { CoachSpacing, CoachRadius } from "../scale";

/**
 * The home screen of the coach.
 *
 * The screen answers two questions before the user starts a session: how ready
 * are they, and what did they do last time. Everything else is one tap away.
 */
export function CoachHomeScreen() {
  const colors = useCoachColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getToken } = useAuth();
  const { t } = useLocale();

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
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <Stack.Screen options={{ title: t("coach.session.homeTitle") }} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + CoachSpacing.lg,
            paddingBottom: insets.bottom + CoachSpacing.xxl,
          },
        ]}
      >
        <ScreenHeader
          canGoBack={false}
          description={t("navigation.question.coach")}
          eyebrow={t("mobile.coach.title")}
          title={t("mobile.coach.startSession")}
        />

        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : (
          <>
            {error ? (
              <View
                style={[
                  styles.notice,
                  { backgroundColor: colors.mist, borderColor: colors.line },
                ]}
              >
                <Ionicons name="cloud-offline" size={20} color={colors.muted} />
                <AivoText style={[styles.noticeText, { color: colors.muted }]}>
                  {error}
                </AivoText>
              </View>
            ) : null}

            <ReadinessCard bodyState={bodyState} />
            <Button
              icon={<Ionicons name="play" size={20} color={colors.accentInk} />}
              label={t("mobile.coach.startSession")}
              onPress={() => router.push("/plan/workout/exercise")}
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
              <Ionicons color={colors.brand} name="time-outline" size={18} />

              <AivoText style={[styles.historyLabel, { color: colors.ink }]}>
                {t("coach.session.historyTitle")}
              </AivoText>

              <Ionicons color={colors.muted} name="chevron-forward" size={18} />
            </Pressable>

            {recommendations.length > 0 ? (
              <View style={styles.section}>
                <AivoText style={[styles.sectionTitle, { color: colors.ink }]}>
                  {t("coach.recommendations")}
                </AivoText>

                {recommendations.slice(0, 3).map((recommendation) => (
                  <View
                    key={recommendation.id}
                    style={[
                      styles.recommendation,
                      { backgroundColor: colors.surface, borderColor: colors.line },
                    ]}
                  >
                    <View
                      style={[
                        styles.recommendationIcon,
                        { backgroundColor: colors.mist },
                      ]}
                    >
                      <Ionicons
                        name={iconFor(recommendation.type)}
                        size={20}
                        color={colors.brand}
                      />
                    </View>

                    <View style={styles.recommendationBody}>
                      <AivoText
                        style={[styles.recommendationTitle, { color: colors.ink }]}
                      >
                        {recommendation.title}
                      </AivoText>
                      <AivoText
                        style={[styles.recommendationReason, { color: colors.muted }]}
                      >
                        {recommendation.reason}
                      </AivoText>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

/**
 * The readiness card of the coach home.
 */
function ReadinessCard({ bodyState }: { bodyState: BodyState | null }) {
  const colors = useCoachColors();
  const { t } = useLocale();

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
        <AivoText style={[styles.readinessTitle, { color: colors.ink }]}>
          {t("coach.bodyState")}
        </AivoText>

        <View style={[styles.readinessBadge, { backgroundColor: colors.mist }]}>
          <AivoText style={[styles.readinessBadgeText, { color: badgeColor }]}>
            {label}
          </AivoText>
        </View>
      </View>

      <AivoText style={[styles.readinessBody, { color: colors.muted }]}>
        {bodyState.message ?? t("coach.noBodyState")}
      </AivoText>

      {bodyState.factors.length > 0 ? (
        <View style={styles.factorRow}>
          {bodyState.factors.slice(0, 3).map((factor) => (
            <View
              key={factor}
              style={[styles.factor, { backgroundColor: colors.mist }]}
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
  root: {
    flex: 1,
  },
  content: {
    padding: CoachSpacing.xl,
    gap: CoachSpacing.lg,
  },
  loading: {
    paddingVertical: CoachSpacing.xxl,
    alignItems: "center",
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.sm,
    padding: CoachSpacing.md,
    borderRadius: CoachRadius.md,
    borderWidth: 1,
  },
  noticeText: {
    ...Typography.small,
    flex: 1,
  },
  readiness: {
    padding: CoachSpacing.lg,
    borderRadius: CoachRadius.lg,
    borderWidth: 1,
    gap: CoachSpacing.sm,
  },
  readinessHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: CoachSpacing.md,
  },
  readinessTitle: {
    ...Typography.subheading,
  },
  readinessBadge: {
    paddingHorizontal: CoachSpacing.md,
    paddingVertical: CoachSpacing.xs,
    borderRadius: CoachRadius.pill,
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
    gap: CoachSpacing.sm,
    marginTop: CoachSpacing.xs,
  },
  factor: {
    paddingHorizontal: CoachSpacing.md,
    paddingVertical: CoachSpacing.xs,
    borderRadius: CoachRadius.pill,
  },
  factorText: {
    ...Typography.caption,
  },
  historyLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: CoachSpacing.md,
    minHeight: 52,
    padding: CoachSpacing.md,
    borderRadius: CoachRadius.md,
    borderWidth: 1,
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
    gap: CoachSpacing.md,
  },
  sectionTitle: {
    ...Typography.subheading,
  },
  recommendation: {
    flexDirection: "row",
    gap: CoachSpacing.md,
    padding: CoachSpacing.lg,
    borderRadius: CoachRadius.md,
    borderWidth: 1,
  },
  recommendationIcon: {
    width: 40,
    height: 40,
    borderRadius: CoachRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  recommendationBody: {
    flex: 1,
    gap: CoachSpacing.xs,
  },
  recommendationTitle: {
    ...Typography.body,
    fontWeight: "600",
  },
  recommendationReason: {
    ...Typography.small,
  },
});
