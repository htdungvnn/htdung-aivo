"use client";

import type { ScheduleDay, ScheduleWeekSummary } from "@aivo/types";
import { formatNumber, scheduleDayShortKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The overview of the week.
 *
 * The card shows the totals of the week and the load of every day. The load
 * of a day is the number of the activities the server planned for it, so
 * the bars compare the days the way the engine built them.
 */
export function PlanWeekOverview({
  days,
  summary,
  testId,
}: {
  /** The seven days of the week, as the server sent them. */
  days: ScheduleDay[];
  /** The totals of the week, counted by the engine. */
  summary: ScheduleWeekSummary;
  testId?: string;
}) {
  const { locale, t } = useLocale();

  const number = (value: number): string => formatNumber(locale, value);

  // The busiest day of the week sets the scale of the bars, so the days
  // compare with each other and not with an arbitrary number.
  const busiest = days.reduce(
    (highest, day) => Math.max(highest, day.items.length),
    0,
  );

  return (
    <section
      className="flex flex-col gap-5 rounded-[var(--radius-panel)] border border-line bg-surface/80 p-6 backdrop-blur-xl"
      data-testid={testId}
    >
      <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">
        {t("web.plan.week.title")}
      </h2>

      <dl className="grid grid-cols-2 gap-3">
        <Tile
          label={t("web.plan.week.workouts")}
          testId="plan-week-workouts"
          value={number(summary.workoutItems)}
        />
        <Tile
          label={t("web.plan.week.recovery")}
          testId="plan-week-recovery"
          value={number(summary.recoveryItems)}
        />
        <Tile
          label={t("web.plan.week.items")}
          testId="plan-week-items"
          value={number(summary.totalItems)}
        />
        <Tile
          label={t("web.plan.week.completed")}
          testId="plan-week-completed"
          value={number(summary.completedItems)}
        />
      </dl>

      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-semibold text-ink">
            {t("web.plan.week.workload")}
          </span>
          <span className="text-xs text-muted">
            {t("web.plan.week.workloadHint")}
          </span>
        </div>

        {days.length === 0 ? (
          <p className="text-sm text-muted" data-testid="plan-week-empty">
            {t("web.plan.week.empty")}
          </p>
        ) : (
          <div
            className="flex h-28 items-end gap-2 rounded-[var(--radius-card)] bg-surface-alt px-3 pt-3"
            data-testid="plan-week-workload"
          >
            {days.map((day) => (
              <div
                className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                key={day.date}
              >
                <div
                  aria-label={t("web.plan.week.workloadHint")}
                  aria-valuemax={busiest}
                  aria-valuemin={0}
                  aria-valuenow={day.items.length}
                  className="w-full rounded-t-full bg-brand-surface/60"
                  role="progressbar"
                  style={{
                    height:
                      busiest > 0
                        ? `${Math.max(4, (day.items.length / busiest) * 100)}%`
                        : "4%",
                  }}
                />

                <span className="text-xs font-medium text-muted">
                  {t(scheduleDayShortKey(day.weekday))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * One tile of the overview.
 */
function Tile({
  label,
  value,
  testId,
}: {
  label: string;
  value: string;
  testId: string;
}) {
  return (
    <div
      className="flex flex-col gap-1 rounded-[var(--radius-card)] bg-surface-alt px-4 py-3"
      data-testid={testId}
    >
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="text-xl font-bold tracking-[-0.02em] text-ink tabular-nums">
        {value}
      </dd>
    </div>
  );
}
