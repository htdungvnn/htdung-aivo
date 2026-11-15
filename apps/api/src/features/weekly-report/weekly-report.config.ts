/**
 * The configuration of the weekly report.
 *
 * The thresholds and the limits live in configuration and never inside a
 * formula, so they can be tuned without touching the engine. The model
 * identifiers do not live here at all: they live in the model registry, and
 * the router resolves them from the tier of the task.
 */

/** The configuration of the weekly report. */
export type WeeklyReportConfig = {
  /**
   * The timezone used when the client does not send one.
   */
  defaultTimeZone: string;
  /**
   * The number of reports the history returns at most.
   *
   * The history never returns an unbounded list: a report is a week, so
   * 52 reports cover a year.
   */
  historyLimit: number;
};

/** The configuration used when nothing is configured. */
const DEFAULT_CONFIG: WeeklyReportConfig = {
  defaultTimeZone: "Asia/Ho_Chi_Minh",
  historyLimit: 52,
};

/**
 * Read the weekly report configuration from the bindings of the Worker.
 *
 * The environment is unknown, so every read is defensive: a missing variable
 * falls back to the default instead of breaking the Worker.
 */
export function resolveWeeklyReportConfig(
  env: Record<string, unknown>,
): WeeklyReportConfig {
  const text = (name: string, fallback: string): string => {
    const value = env[name];

    return typeof value === "string" && value.trim().length > 0
      ? value.trim()
      : fallback;
  };

  const limit = Number(env["WEEKLY_REPORT_HISTORY_LIMIT"]);

  return {
    defaultTimeZone: text(
      "WEEKLY_REPORT_DEFAULT_TIMEZONE",
      DEFAULT_CONFIG.defaultTimeZone,
    ),
    historyLimit:
      Number.isInteger(limit) && limit > 0 && limit <= 52
        ? limit
        : DEFAULT_CONFIG.historyLimit,
  };
}
