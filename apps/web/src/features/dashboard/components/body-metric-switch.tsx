"use client";

import type { DashboardBodyMetric } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The metrics the body chart can show.
 *
 * The metrics are the ones the API accepts, so the switch never offers a
 * metric the server would refuse.
 */
export const BODY_METRICS: readonly DashboardBodyMetric[] = ["weight", "bmi"];

/**
 * The switch of the metric of the body.
 *
 * The switch lets the user read the chart of the weight or the chart of the
 * body mass index. It only shows a metric the data of the user supports, so
 * a user without a height never sees a body mass index that cannot be
 * computed.
 */
export function BodyMetricSwitch({
  available,
  selected,
  onSelect,
}: {
  /** The metrics the data of the user supports. */
  available: readonly DashboardBodyMetric[];
  /** The metric that is currently shown. */
  selected: DashboardBodyMetric;
  /** Change the metric of the chart. */
  onSelect: (metric: DashboardBodyMetric) => void;
}) {
  const { t } = useLocale();

  const shown = BODY_METRICS.filter((metric) => available.includes(metric));

  if (shown.length < 2) {
    return null;
  }

  return (
    <div
      aria-label={t("dashboard.body.title")}
      className="mt-6 flex w-fit gap-1 rounded-full bg-mist p-1"
      data-testid="dashboard-body-metric-switch"
      role="tablist"
    >
      {shown.map((metric) => {
        const isSelected = metric === selected;

        return (
          <button
            aria-selected={isSelected}
            className={
              isSelected
                ? "rounded-full bg-surface px-4 py-2 text-sm font-semibold text-ink shadow-sm"
                : "rounded-full px-4 py-2 text-sm font-semibold text-muted transition-colors hover:text-ink"
            }
            key={metric}
            onClick={() => onSelect(metric)}
            role="tab"
            type="button"
          >
            {t(
              metric === "bmi"
                ? "dashboard.body.metric.bmi"
                : "dashboard.body.metric.weight",
            )}
          </button>
        );
      })}
    </div>
  );
}
