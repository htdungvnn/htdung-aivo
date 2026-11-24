"use client";

import type { ReactNode } from "react";
import { Bolt, Flame, ListChecks, Timer } from "lucide-react";

import { formatNumber } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * One metric of the day.
 *
 * The card carries a name, a value and the track of the value against its
 * target. The progress is the ratio of two numbers the server sent, so the
 * card never measures anything on its own.
 */
type PlanMetric = {
  /** The name of the metric. */
  label: string;
  /** The value of the metric, already formatted. */
  value: string;
  /** The share of the target the value reaches, from 0 to 1. `null` when the target is missing. */
  progress: number | null;
  /** The icon of the metric. */
  icon: ReactNode;
  /** The test id of the card. */
  testId: string;
};

/**
 * The four metrics of the day.
 *
 * The cards answer the four questions the user asks about a day: how far the
 * plan is, how much energy is left, how much the body moved and how long the
 * discipline held.
 *
 * Every number comes from the server. A metric the server did not send stays
 * missing instead of being shown as a zero.
 */
export function PlanMetrics({
  completedItems,
  totalItems,
  consumedCalories,
  targetCalories,
  workoutMinutes,
  streakDays,
  testId,
}: {
  /** The number of the activities of the day that are done. */
  completedItems: number;
  /** The number of the activities of the day. */
  totalItems: number;
  /** The calories of the day that were eaten, `null` when they are unknown. */
  consumedCalories: number | null;
  /** The calorie target of the day, `null` when there is no plan. */
  targetCalories: number | null;
  /** The number of minutes of training of the day. */
  workoutMinutes: number;
  /** The number of days of the streak of the user. */
  streakDays: number;
  testId?: string;
}) {
  const { locale, t } = useLocale();

  const number = (value: number): string => formatNumber(locale, value);

  const metrics: PlanMetric[] = [
    {
      label: t("web.plan.metric.progress"),
      value: t("web.plan.metric.progressValue", {
        completed: number(completedItems),
        total: number(totalItems),
      }),
      progress: totalItems > 0 ? completedItems / totalItems : null,
      icon: <ListChecks aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />,
      testId: "plan-metric-progress",
    },
    {
      label: t("web.plan.metric.energy"),
      value:
        consumedCalories === null || targetCalories === null
          ? "—"
          : t("web.plan.metric.energyValue", {
              consumed: number(consumedCalories),
              target: number(targetCalories),
            }),
      progress:
        consumedCalories === null ||
        targetCalories === null ||
        targetCalories === 0
          ? null
          : consumedCalories / targetCalories,
      icon: <Flame aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />,
      testId: "plan-metric-energy",
    },
    {
      label: t("web.plan.metric.activeMinutes"),
      value: t("web.plan.metric.activeMinutesValue", {
        minutes: number(workoutMinutes),
      }),
      progress: null,
      icon: <Timer aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />,
      testId: "plan-metric-active-minutes",
    },
    {
      label: t("web.plan.metric.discipline"),
      value: t("web.plan.metric.disciplineValue", { days: number(streakDays) }),
      progress: null,
      icon: <Bolt aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />,
      testId: "plan-metric-discipline",
    },
  ];

  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      data-testid={testId}
    >
      {metrics.map((metric) => (
        <MetricCard key={metric.testId} metric={metric} />
      ))}
    </div>
  );
}

/**
 * One card of the metrics.
 */
function MetricCard({ metric }: { metric: PlanMetric }) {
  const fill =
    metric.progress === null ? null : Math.max(0, Math.min(1, metric.progress));

  return (
    <section
      className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-line bg-surface/80 p-5 backdrop-blur-xl"
      data-testid={metric.testId}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[0.6875rem] font-bold tracking-[0.12em] text-muted uppercase">
          {metric.label}
        </span>

        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[var(--radius-control)] bg-surface-alt text-brand">
          {metric.icon}
        </span>
      </div>

      <p className="text-3xl font-extrabold tracking-[-0.03em] text-ink tabular-nums">
        {metric.value}
      </p>

      <div
        aria-hidden="true"
        className="h-2 w-full overflow-hidden rounded-full bg-surface-alt"
      >
        {fill !== null && fill > 0 ? (
          <div
            className="h-full rounded-full bg-brand-surface"
            style={{ width: `${fill * 100}%` }}
          />
        ) : null}
      </div>
    </section>
  );
}
