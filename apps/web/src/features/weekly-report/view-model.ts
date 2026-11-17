import type { WeeklyMetric, WeeklyReport } from "@aivo/types";
import {
  shortDateLabel,
  t,
  weeklyComparisonLabel,
  weeklyMetricLabel,
  weeklyMetricValue,
  type Locale,
} from "@aivo/i18n";

/**
 * The presentation of the weekly report.
 *
 * The Web app never calculates a number: every helper here only turns a
 * value the server sent into a string the interface can show. The helpers of
 * the shared package do the work, so the Web app and the Mobile app always
 * render the same number in the same way.
 */

/**
 * The state of a metric, as the interface shows it.
 */
export type MetricDisplay = {
  /** The label of the metric. */
  label: string;
  /** The value with its unit, or the missing state. */
  value: string;
  /** The comparison with the week before, when there is one. */
  trend: string | null;
  /** True when the metric was never recorded. */
  missing: boolean;
};

/**
 * Turn a metric of the report into its presentation.
 */
export function toMetricDisplay(
  locale: Locale,
  metric: WeeklyMetric,
): MetricDisplay {
  return {
    label: weeklyMetricLabel(locale, metric),
    value: weeklyMetricValue(locale, metric),
    trend: weeklyComparisonLabel(locale, metric),
    missing: metric.state !== "VALUE",
  };
}

/**
 * The title of a period of the report.
 */
export function periodTitle(
  locale: Locale,
  report: Pick<WeeklyReport, "periodStart" | "periodEnd">,
): string {
  // The day and the month are enough to name a week, in the order of the
  // locale, as on Mobile.
  return t(locale, "weeklyReport.week", {
    from: shortDateLabel(locale, report.periodStart),
    to: shortDateLabel(locale, report.periodEnd),
  });
}
