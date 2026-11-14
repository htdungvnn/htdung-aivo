import type {
  WeeklyMetric,
  WeeklyComparison,
} from "@aivo/types";

import { dictionaries, type TranslationKey } from "./dictionaries";
import {
  weeklyMetricKey,
  weeklyTrendKey,
  weeklyUnitKey,
} from "./dictionaries/weekly-report";
import { translate, type TranslationVars } from "./translate";
import type { Locale } from "./locale";

/**
 * The presentation of a metric of the weekly report.
 *
 * The helpers live in the shared package, so the Web app and the Mobile app
 * render the same number in the same way. They never calculate anything: a
 * helper only turns a value the server sent into a string.
 */

/**
 * Translate a key of the report.
 */
function reportTranslate(
  locale: Locale,
  key: TranslationKey,
  vars?: TranslationVars,
): string {
  return translate(dictionaries, locale, key, vars);
}

/**
 * The number of decimals of a metric.
 *
 * A weight is shown with one decimal, everything else is a whole number.
 */
function decimalsOf(unit: string): number {
  return unit === "kg" ? 1 : 0;
}

/**
 * Format the value of a metric with its unit.
 */
export function weeklyMetricValue(
  locale: Locale,
  metric: Pick<WeeklyMetric, "value" | "unit" | "state">,
): string {
  if (metric.state !== "VALUE" || metric.value === null) {
    return reportTranslate(
      locale,
      metric.state === "NOT_APPLICABLE"
        ? "weeklyReport.notApplicable"
        : "weeklyReport.missing",
    );
  }

  const number = metric.value.toFixed(decimalsOf(metric.unit));

  return metric.unit === "percent"
    ? `${number}%`
    : `${number} ${reportTranslate(locale, weeklyUnitKey(metric.unit))}`;
}

/**
 * The label of a metric.
 */
export function weeklyMetricLabel(
  locale: Locale,
  metric: Pick<WeeklyMetric, "id">,
): string {
  return reportTranslate(locale, weeklyMetricKey(metric.id));
}

/**
 * The comparison of a metric with the week before.
 *
 * The label names the direction of the change and the size of it, so the
 * user never has to read a raw number without a context.
 */
export function weeklyComparisonLabel(
  locale: Locale,
  metric: Pick<WeeklyMetric, "value" | "unit" | "state" | "comparison">,
): string | null {
  const comparison: WeeklyComparison | null = metric.comparison;

  if (comparison === null || metric.state !== "VALUE") {
    return null;
  }

  const size = Math.abs(comparison.absoluteChange).toFixed(
    decimalsOf(metric.unit),
  );

  return `${reportTranslate(locale, weeklyTrendKey(comparison.direction))} · ${reportTranslate(
    locale,
    "weeklyReport.trend.change",
    {
      value:
        metric.unit === "percent"
          ? `${size}%`
          : `${size} ${reportTranslate(locale, weeklyUnitKey(metric.unit))}`,
    },
  )}`;
}
