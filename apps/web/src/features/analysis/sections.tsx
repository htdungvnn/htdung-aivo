"use client";

import type {
  AnalysisInsight,
  BodyAnalysis,
  MovementAnalysis,
  NutritionAnalysis,
  RecoveryAnalysis,
  WorkoutAnalysis,
} from "@aivo/types";
import {
  bodyMetrics,
  dimensionMetrics,
  insightTypeKey,
  movementMetrics,
  nutritionMetrics,
  recoveryMetrics,
  recoveryKey,
  trendKey,
  workoutMetrics,
  type AnalysisDimension,
  type DimensionDomain,
  type DisplayMetric,
} from "@aivo/analysis-content";
import { copyText } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

import { AivoBarChart } from "./charts/aivo-bar-chart";
import { AivoLineChart } from "./charts/aivo-line-chart";
import { AivoProgressChart } from "./charts/aivo-progress-chart";

/**
 * The sections of the analysis.
 *
 * The overview shows every section, and the screen of a single dimension
 * shows one of them. Both screens read the same components, so a section
 * never says one thing on the overview and another thing on its own screen.
 *
 * Every section takes the domain of the server, so the overview and the
 * dimension endpoint feed the very same markup.
 */

/**
 * One metric of the analysis.
 */
export function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-mist px-4 py-3">
      <dt className="text-xs tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-ink">{value}</dd>
    </div>
  );
}

/**
 * The metrics of a domain, with the missing values called out.
 */
export function MetricGrid({ metrics }: { metrics: DisplayMetric[] }) {
  const { t } = useLocale();

  return (
    <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
      {metrics.map((metric) => (
        <Metric
          key={metric.label}
          label={t(metric.label)}
          value={
            metric.value === null
              ? t("analysis.missing")
              : metric.isTranslationKey
                ? t(metric.value as never)
                : metric.value
          }
        />
      ))}
    </dl>
  );
}

/**
 * The section of the body.
 */
export function BodySection({
  body,
  from,
  to,
}: {
  body: BodyAnalysis;
  from: string;
  to: string;
}) {
  const { locale, t } = useLocale();

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
      data-testid="analysis-body"
    >
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">
        {t("analysis.section.body")}
      </h2>

      <MetricGrid metrics={bodyMetrics(locale, body)} />

      <div className="mt-7">
        {body.weightSeries.points.length === 0 ? (
          <p
            className="text-[1.0625rem] leading-relaxed text-muted"
            data-testid="analysis-chart-empty"
          >
            {t("analysis.chart.empty")}
          </p>
        ) : (
          <AivoLineChart
            label={t("analysis.chart.summary", {
              label: t("analysis.chart.weightTitle"),
              from,
              to,
            })}
            series={[body.weightSeries, body.weightMovingAverageSeries]}
            target={body.targetWeightKg}
          />
        )}
      </div>

      <p className="mt-4 text-sm text-muted">
        {t(trendKey(body.weightTrend.direction))} ·{" "}
        {t("analysis.metric.confidence")}:{" "}
        {t(`analysis.confidence.${body.confidence}` as const)}
      </p>
    </section>
  );
}

/**
 * The section of the goal.
 */
export function GoalSection({
  goal,
}: {
  goal: {
    type: "weight_loss" | "weight_gain" | "maintain" | "unknown";
    progressPercent: number | null;
  };
}) {
  const { t } = useLocale();

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
      data-testid="analysis-goal"
    >
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">
        {t("analysis.section.goal")}
      </h2>

      <div className="mt-6">
        <AivoProgressChart
          label={t(`analysis.goal.${goal.type}` as never)}
          value={goal.progressPercent}
          valueLabel={
            goal.progressPercent === null
              ? t("analysis.missing")
              : `${Math.round(goal.progressPercent * 100)}%`
          }
        />
      </div>
    </section>
  );
}

/**
 * The section of the nutrition.
 */
export function NutritionSection({
  nutrition,
  from,
  to,
}: {
  nutrition: NutritionAnalysis;
  from: string;
  to: string;
}) {
  const { locale, t } = useLocale();

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
      data-testid="analysis-nutrition"
    >
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">
        {t("analysis.section.nutrition")}
      </h2>

      <MetricGrid metrics={nutritionMetrics(locale, nutrition)} />

      <div className="mt-7">
        {nutrition.caloriesSeries.points.length === 0 ? (
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {t("analysis.chart.empty")}
          </p>
        ) : (
          <AivoLineChart
            label={t("analysis.chart.summary", {
              label: t("analysis.chart.caloriesTitle"),
              from,
              to,
            })}
            series={[nutrition.caloriesSeries]}
            target={nutrition.targetCalories}
          />
        )}
      </div>
    </section>
  );
}

/**
 * The section of the workout.
 */
export function WorkoutSection({
  workout,
  from,
  to,
}: {
  workout: WorkoutAnalysis;
  from: string;
  to: string;
}) {
  const { locale, t } = useLocale();

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
      data-testid="analysis-workout"
    >
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">
        {t("analysis.section.workout")}
      </h2>

      <MetricGrid metrics={workoutMetrics(locale, workout)} />

      <div className="mt-7">
        {workout.weeklyFrequencySeries.points.length === 0 ? (
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {t("analysis.chart.empty")}
          </p>
        ) : (
          <AivoBarChart
            label={t("analysis.chart.summary", {
              label: t("analysis.chart.sessionsTitle"),
              from,
              to,
            })}
            series={[workout.weeklyFrequencySeries]}
          />
        )}
      </div>
    </section>
  );
}

/**
 * The section of the movement.
 */
export function MovementSection({
  movement,
  from,
  to,
}: {
  movement: MovementAnalysis;
  from: string;
  to: string;
}) {
  const { locale, t } = useLocale();

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
      data-testid="analysis-movement"
    >
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">
        {t("analysis.section.movement")}
      </h2>

      <MetricGrid metrics={movementMetrics(locale, movement)} />

      <div className="mt-7">
        {movement.qualitySeries.points.length === 0 ? (
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {t("analysis.chart.empty")}
          </p>
        ) : (
          <AivoLineChart
            label={t("analysis.chart.summary", {
              label: t("analysis.chart.qualityTitle"),
              from,
              to,
            })}
            series={[movement.qualitySeries]}
          />
        )}
      </div>
    </section>
  );
}

/**
 * The section of the recovery.
 */
export function RecoverySection({
  recovery,
}: {
  recovery: RecoveryAnalysis;
}) {
  const { locale, t } = useLocale();

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
      data-testid="analysis-recovery"
    >
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">
        {t("analysis.section.recovery")}
      </h2>

      <MetricGrid metrics={recoveryMetrics(locale, recovery)} />
    </section>
  );
}

/**
 * The section of the insights.
 */
export function InsightsSection({
  insights,
}: {
  insights: AnalysisInsight[];
}) {
  const { locale, t } = useLocale();

  return (
    <section data-testid="analysis-insights">
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">
        {t("analysis.section.insights")}
      </h2>

      {insights.length === 0 ? (
        <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
          {t("analysis.insights.empty")}
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {insights.map((insight) => (
            <li
              className="rounded-[var(--radius-card)] border border-line bg-surface p-5"
              data-testid="analysis-insight"
              key={insight.id}
            >
              <p className="text-xs font-semibold tracking-wide text-brand/70">
                {t(insightTypeKey(insight.type))}
              </p>
              <p className="mt-1 text-[1.0625rem] font-semibold text-ink">
                {copyText(locale, insight.title)}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {copyText(locale, insight.message)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * The section of a single dimension.
 *
 * The screen of a dimension shows the section of that dimension and nothing
 * else, so the user reads one subject at a time.
 */
export function DimensionSection({
  dimension,
  domain,
}: {
  dimension: AnalysisDimension;
  domain: DimensionDomain;
}) {
  switch (dimension) {
    case "body":
      return domain.body ? (
        <BodySection body={domain.body} from={domain.from} to={domain.to} />
      ) : null;
    case "nutrition":
      return domain.nutrition ? (
        <NutritionSection
          from={domain.from}
          nutrition={domain.nutrition}
          to={domain.to}
        />
      ) : null;
    case "workout":
      return domain.workout ? (
        <WorkoutSection
          from={domain.from}
          to={domain.to}
          workout={domain.workout}
        />
      ) : null;
    case "movement":
      return domain.movement ? (
        <MovementSection
          from={domain.from}
          movement={domain.movement}
          to={domain.to}
        />
      ) : null;
    case "recovery":
      return domain.recovery ? (
        <RecoverySection recovery={domain.recovery} />
      ) : null;
    case "insights":
      return <InsightsSection insights={domain.insights ?? []} />;
  }
}

/**
 * The metrics of a dimension, for a screen that shows only the numbers.
 */
export function dimensionMetricRows(
  locale: Parameters<typeof dimensionMetrics>[0],
  overview: {
    body: BodyAnalysis;
    nutrition: NutritionAnalysis;
    workout: WorkoutAnalysis;
    movement: MovementAnalysis;
    recovery: RecoveryAnalysis;
  },
  dimension: AnalysisDimension,
) {
  if (dimension === "insights") {
    return [];
  }

  return dimensionMetrics(
    locale,
    overview as Parameters<typeof dimensionMetrics>[1],
    dimension,
  );
}
