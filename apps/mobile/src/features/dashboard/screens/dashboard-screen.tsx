import { useCallback, useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import type { DailyMission } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { ViewFade } from "@/components/motion";
import { formatDate, formatNumber } from "@aivo/i18n";
import { Typography } from "@/constants/typography";
import { TrialChip } from "@/features/billing/components/trial-chip";
import { useLocale } from "@/features/settings/locale-provider";

import { BodyMetricSwitch } from "../components/body-metric-switch";
import { HomeCard } from "../home/components/home-card";
import { HomeHeader } from "../home/components/home-header";
import { HomeQuestBanner } from "../home/components/home-quest-banner";
import { HomeQuestCard } from "../home/components/home-quest-card";
import { HomeStreakCard } from "../home/components/home-streak-card";
import { TodayCopilotCard } from "../home/components/today-copilot-card";
import { TodayNextActionCard } from "../home/components/today-next-action-card";
import { TodayNutritionCard } from "../home/components/today-nutrition-card";
import { TodayRingsCard } from "../home/components/today-rings-card";
import { TodayWorkoutCard } from "../home/components/today-workout-card";
import { WeekHeroCard } from "../home/components/week-hero-card";
import { WeekInsightsCard } from "../home/components/week-insights-card";
import { WeekNutritionCard } from "../home/components/week-nutrition-card";
import { WeekWorkoutCard } from "../home/components/week-workout-card";
import { HomeRadius, HomeSpacing } from "../home/scale";
import { useHomeColors } from "../home/theme";
import { useHomeData } from "../home/hooks/use-home-data";
import {
  latestMeal,
  macroKey,
  mealName,
  mealSourceKey,
  mealTypeKey,
  ringStatus,
  ringStatusKey,
  scheduleTitleKey,
  weekDays,
  weekProgress,
  weightChange,
  workoutOfDay,
} from "../home/view-model";
import { briefKey, briefValues } from "../view-model";

/**
 * The Home dashboard of AIVO.
 *
 * The page holds two views side by side: "Hôm nay", what the user does
 * today, and "Lịch sử theo tuần", the history of the week. Both are built
 * on the forest palette of the Home, so the page reads as one field.
 *
 * Every number comes from the server. The screen never calculates a metric.
 */
export function DashboardContent({
  view = "today",
}: {
  /**
   * The tab of the Home page: the day itself, or the history of the period
   * (a week by default).
   */
  view?: "today" | "history";
} = {}) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const colors = useHomeColors();
  const styles = useStyles();
  const {
    dashboard,
    missions,
    day,
    meals,
    weekDays: calendarDays,
    isLoading,
    hasError,
    period,
    setPeriod,
    bodyMetric,
    setBodyMetric,
    pendingId,
    reload,
    complete,
  } = useHomeData();

  /**
   * A number of the dashboard.
   *
   * The number is formatted with the locale of the interface, so a
   * Vietnamese reader gets `1.234` where an English reader gets `1,234`.
   */
  const number = useCallback(
    (value: number): string => formatNumber(locale, value),
    [locale],
  );

  const rings = useMemo(() => {
    if (!dashboard) {
      return [];
    }

    const { today } = dashboard;

    const calories = {
      id: "calories" as const,
      value:
        today.calories.consumedCalories === null
          ? "—"
          : number(Math.round(today.calories.consumedCalories)),
      caption:
        today.calories.calorieTarget === null
          ? undefined
          : t("dashboard.home.ring.calories.caption", {
              target: number(Math.round(today.calories.calorieTarget)),
            }),
      label: t("dashboard.card.calories"),
      status: ringStatus(today.calories.progress),
      statusLabel: "",
      progress: today.calories.progress,
      color: colors.brandSurface,
    };

    const nutrition = {
      id: "nutrition" as const,
      value:
        today.nutrition.progress === null
          ? "—"
          : `${number(Math.round(today.nutrition.progress * 100))}%`,
      caption: undefined,
      label: t("dashboard.card.nutrition"),
      status: ringStatus(today.nutrition.progress),
      statusLabel: "",
      progress: today.nutrition.progress,
      color: colors.brand,
    };

    const workout = {
      id: "workout" as const,
      value:
        today.workout.minutes === null
          ? "—"
          : number(Math.round(today.workout.minutes)),
      caption: t("dashboard.card.minutes"),
      label: t("dashboard.card.workout"),
      status: ringStatus(today.workout.progress),
      statusLabel: "",
      progress: today.workout.progress,
      color: colors.tertiary,
    };

    return [calories, nutrition, workout].map((ring) => ({
      ...ring,
      statusLabel: t(ringStatusKey(ring.status)),
    }));
  }, [colors, dashboard, number, t]);

  if (isLoading && !dashboard) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.canvas }]}>
        <ActivityIndicator color={colors.brand} />
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("dashboard.loading")}
        </AivoText>
      </View>
    );
  }

  if (hasError && !dashboard) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.canvas }]}>
        <ErrorState
          onRetry={reload}
          retryLabel={t("common.tryAgain")}
          testID="dashboard-error"
          title={t("dashboard.loadFailed")}
        />
      </View>
    );
  }

  if (!dashboard) {
    return null;
  }

  const { today, body, workout, nutrition, brief, insights, score } = dashboard;

  const macros = today.nutrition.macros.map((macro) => ({
    id: macro.id,
    label: t(macroKey(macro.id)),
    value:
      macro.consumed === null
        ? t("dashboard.missing")
        : macro.target === null
          ? `${number(Math.round(macro.consumed))} g`
          : `${number(Math.round(macro.consumed))} / ${number(Math.round(macro.target))} g`,
    progress: macro.progress,
    color:
      macro.id === "protein"
        ? colors.tertiary
        : macro.id === "carbohydrates"
          ? colors.brand
          : colors.brandSurface,
  }));

  const meal = latestMeal(meals);
  const sourceKey = meal ? mealSourceKey(meal.source) : null;

  const workoutItem = day ? workoutOfDay(day.items) : null;
  const workoutTitle = workoutItem
    ? scheduleTitleKey(workoutItem)
      ? t(scheduleTitleKey(workoutItem)!)
      : workoutItem.title
    : null;

  const missionRows = (missions?.missions ?? []).map((mission) => {
    const done = mission.status === "COMPLETED";

    return {
      mission,
      done,
      title: t(`missions.kind.${mission.kind}` as never),
      progress: t("missions.mission.progress", {
        current: Math.round(mission.currentValue),
        target: Math.round(mission.target),
        unit: t(`missions.unit.${mission.unit}` as never),
      }),
      xp: t("missions.mission.xp", { xp: mission.xpReward }),
      manual: mission.manual,
    };
  });

  const progress = weekProgress(calendarDays);
  const days = weekDays(calendarDays, dashboard.date);
  const change = weightChange(dashboard);

  const todayTitle = formatDate(locale, `${dashboard.date}T00:00:00`, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <View style={styles.body}>
      {view === "today" ? (
        <ViewFade key="today" style={styles.body}>
          <TrialChip />

          <HomeHeader
            streak={missions?.streak.streak.currentStreak ?? null}
            subtitle={todayTitle}
            testID="home-header"
            title={t("dashboard.title")}
          />

          {/*
            The next action comes first: it is the answer to the question
            the user opened the app for, so it must not be pushed down by
            the report of the day.
          */}
          <TodayNextActionCard
            action={dashboard.nextAction}
            onPress={(href) => router.push(href as never)}
            testID="home-next-action"
          />

          <TodayRingsCard
            bmi={
              body.values.bmi === null
                ? t("dashboard.missing")
                : number(Math.round(body.values.bmi * 10) / 10)
            }
            rings={rings}
            testID="home-today-rings"
            weight={
              body.values.weight === null
                ? t("dashboard.missing")
                : `${number(Math.round(body.values.weight * 10) / 10)} kg`
            }
            weightChange={change?.value ?? null}
          />

          {/*
            The banner of the missions.

            It carries the ring of the missions and the XP of the day, both
            of them counted by the server.
          */}
          <HomeQuestBanner
            completedCount={missions?.progress.completedMissionCount ?? 0}
            earnedXp={missions?.progress.earnedXp ?? 0}
            requiredXp={missions?.progress.requiredXp ?? 0}
            testID="home-quest-banner"
            totalCount={missions?.progress.totalMissionCount ?? 0}
          />

          <HomeQuestCard
            missions={missionRows}
            onComplete={(mission: DailyMission) => void complete(mission)}
            pendingId={pendingId}
            testID="home-quest-card"
          />

          {/*
            The streak of the day and the door to its history.
          */}
          <HomeStreakCard
            days={missions?.streak.streak.currentStreak ?? 0}
            onPressHistory={() => router.push("/home/streak")}
            testID="home-streak-card"
          />

          <TodayNutritionCard
            calorieTarget={
              today.calories.calorieTarget === null
                ? null
                : `${number(Math.round(today.calories.calorieTarget))} kcal`
            }
            macros={macros}
            meal={meal !== null}
            mealCalories={meal ? number(Math.round(meal.nutrition.calories)) : "—"}
            mealName={meal ? mealName(meal) : ""}
            mealProtein={meal ? number(Math.round(meal.nutrition.protein)) : "—"}
            mealSource={sourceKey ? t(sourceKey) : null}
            mealType={meal ? t(mealTypeKey(meal.type)) : ""}
            onScan={() => router.push("/plan/nutrition/scan")}
            testID="home-nutrition"
          />

          <TodayWorkoutCard
            description={workoutItem?.description ?? null}
            duration={workoutItem?.durationMinutes ?? null}
            onStart={() => router.push("/plan/workout")}
            testID="home-workout"
            title={workoutTitle}
          />

          <TodayCopilotCard
            brief={brief.map((item) => t(briefKey(item.kind), briefValues(item.values)))}
            onAsk={() => router.push("/coach")}
            score={score.score}
            testID="home-copilot"
          />
        </ViewFade>
      ) : null}

      {view === "history" ? (
        <ViewFade key="history" style={styles.body}>
          <HomeHeader
            subtitle={t("dashboard.home.week.subtitle")}
            testID="home-header"
            title={t("dashboard.title")}
          />

          <View style={styles.periodRow}>
            {(["7d", "30d", "3m"] as const).map((candidate) => (
              <PressablePeriod
                active={candidate === period}
                key={candidate}
                label={t(`dashboard.home.week.period.${candidate}` as never)}
                onPress={() => setPeriod(candidate)}
              />
            ))}
          </View>

          <WeekHeroCard
            days={days}
            reached={progress.reached}
            testID="home-week-hero"
            total={progress.total}
            trend={null}
          />

          <WeekWorkoutCard
            durationSeries={workout.durationSeries}
            metrics={[
              {
                label: t("dashboard.home.week.sessions"),
                value: number(workout.sessionsThisWeek),
                note: null,
              },
              {
                label: t("dashboard.home.week.minutes"),
                value: number(Math.round(workout.minutesThisWeek)),
                note:
                  workout.sessionsThisWeek > 0
                    ? t("dashboard.home.week.perSession", {
                        minutes: number(
                          Math.round(workout.minutesThisWeek / workout.sessionsThisWeek),
                        ),
                      })
                    : null,
              },
              {
                label: t("dashboard.home.week.plan"),
                value:
                  workout.plannedSessionsThisWeek === null
                    ? t("dashboard.missing")
                    : `${number(workout.sessionsThisWeek)}/${number(workout.plannedSessionsThisWeek)}`,
                note:
                  workout.completionRate === null
                    ? null
                    : `${number(Math.round(workout.completionRate * 100))}%`,
              },
              {
                label: t("dashboard.home.week.progressLabel"),
                value:
                  workout.completionRate === null
                    ? t("dashboard.missing")
                    : `${number(Math.round(workout.completionRate * 100))}%`,
                note: null,
                highlight: true,
              },
            ]}
            testID="home-week-workout"
          />

          <WeekNutritionCard
            caloriesSeries={nutrition.caloriesSeries}
            metrics={[
              {
                label: t("dashboard.nutrition.adherence"),
                value:
                  nutrition.calorieAdherence === null
                    ? t("dashboard.missing")
                    : `${number(Math.round(nutrition.calorieAdherence * 100))}%`,
                note: null,
                highlight: true,
              },
              {
                label: t("dashboard.nutrition.proteinAdherence"),
                value:
                  nutrition.proteinAdherence === null
                    ? t("dashboard.missing")
                    : `${number(Math.round(nutrition.proteinAdherence * 100))}%`,
                note: null,
              },
            ]}
            target={nutrition.calorieTarget}
            testID="home-week-nutrition"
          />

          <WeekInsightsCard
            insights={insights.map((insight) => ({ insight }))}
            onOpenReport={() => router.navigate("/coach/reports")}
            testID="home-week-insights"
          />

          <HomeCard testID="home-week-body">
            <AivoText style={[styles.cardTitle, { color: colors.ink }]}>
              {t("dashboard.body.title")}
            </AivoText>
            <BodyMetricSwitch
              available={body.availableMetrics}
              onSelect={setBodyMetric}
              selected={bodyMetric ?? body.metric}
            />
          </HomeCard>
        </ViewFade>
      ) : null}
    </View>
  );
}

/**
 * One button of the period selector.
 */
function PressablePeriod({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const colors = useHomeColors();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[
        styles.period,
        {
          backgroundColor: active ? colors.brandSurface : colors.surfaceLow,
        },
      ]}
      testID={`home-period-${label}`}
    >
      <AivoText
        style={[
          styles.periodText,
          { color: active ? colors.onBrand : colors.muted },
        ]}
      >
        {label}
      </AivoText>
    </Pressable>
  );
}

/**
 * The styles of the Home.
 */
function useStyles() {
  const colors = useHomeColors();

  return useMemo(
    () =>
      StyleSheet.create({
        body: {
          gap: HomeSpacing.lg,
        },
        centered: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          gap: HomeSpacing.md,
          paddingHorizontal: HomeSpacing.xl,
        },
        muted: {
          ...Typography.small,
        },
        periodRow: {
          flexDirection: "row",
          alignSelf: "flex-start",
          gap: HomeSpacing.sm,
          padding: 4,
          borderRadius: HomeRadius.pill,
          backgroundColor: colors.surfaceLow,
        },
        period: {
          minHeight: 40,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: HomeSpacing.md,
          borderRadius: HomeRadius.pill,
        },
        periodText: {
          ...Typography.caption,
          fontWeight: "700",
        },
        cardTitle: {
          ...Typography.label,
          fontWeight: "700",
        },
      }),
    [colors],
  );
}
