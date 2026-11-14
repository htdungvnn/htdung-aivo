/**
 * The configuration of the weekly report.
 *
 * The thresholds and the limits live in configuration and never inside a
 * formula, so they can be tuned without touching the engine.
 */

/** The configuration of the weekly report. */
export type WeeklyReportConfig = {
  /**
   * The timezone used when the client does not send one.
   *
   * AIVO is a Vietnam-first product, so the fallback is the timezone of
   * Vietnam and never the timezone of the server.
   */
  defaultTimeZone: string;
  /**
   * The number of reports the history returns at most.
   *
   * The history never returns an unbounded list: a report is a week, so
   * 52 reports cover a year.
   */
  historyLimit: number;
  /**
   * The model that rewrites the wording of the report.
   *
   * The model never produces a number of the report: it only rewrites the
   * wording of the content the deterministic engine already calculated.
   */
  summaryModel: string;
};

/** The configuration used when nothing is configured. */
const DEFAULT_CONFIG: WeeklyReportConfig = {
  defaultTimeZone: "Asia/Ho_Chi_Minh",
  historyLimit: 52,
  summaryModel: "@cf/meta/llama-3.1-8b-instruct",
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
    summaryModel: text(
      "WEEKLY_REPORT_SUMMARY_MODEL",
      DEFAULT_CONFIG.summaryModel,
    ),
  };
}
