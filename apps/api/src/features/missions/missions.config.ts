/**
 * The configuration of the daily missions and the streak.
 *
 * The thresholds live in configuration and never inside a component or
 * inside a formula, so they can be tuned without touching the engine.
 */

/** The configuration of the daily missions and the streak. */
export type MissionsConfig = {
  /**
   * The timezone used when the client does not send one.
   *
   * AIVO is a Vietnam-first product, so the fallback is the timezone of
   * Vietnam and never the timezone of the server.
   */
  defaultTimeZone: string;
  /**
   * The number of days the settlement looks back.
   *
   * The settlement never walks the whole history: it only evaluates the
   * days that ended since the last evaluation, and this bound protects the
   * Worker when a user comes back after a long absence.
   */
  settlementLookbackDays: number;
  /**
   * The number of days the calendar shows before the current month.
   *
   * The calendar is a month view, and it always ends on the current day.
   */
  calendarMonthsBack: number;
};

/** The configuration used when nothing is configured. */
const DEFAULT_CONFIG: MissionsConfig = {
  defaultTimeZone: "Asia/Ho_Chi_Minh",
  settlementLookbackDays: 60,
  calendarMonthsBack: 12,
};

/**
 * Read the missions configuration from the bindings of the Worker.
 *
 * The environment is unknown, so every read is defensive: a missing variable
 * falls back to the default instead of breaking the Worker.
 */
export function resolveMissionsConfig(
  env: Record<string, unknown>,
): MissionsConfig {
  const text = (name: string, fallback: string): string => {
    const value = env[name];

    return typeof value === "string" && value.trim().length > 0
      ? value.trim()
      : fallback;
  };

  const lookback = Number(env["MISSIONS_SETTLEMENT_LOOKBACK_DAYS"]);
  const monthsBack = Number(env["MISSIONS_CALENDAR_MONTHS_BACK"]);

  return {
    defaultTimeZone: text(
      "MISSIONS_DEFAULT_TIMEZONE",
      DEFAULT_CONFIG.defaultTimeZone,
    ),
    settlementLookbackDays:
      Number.isInteger(lookback) && lookback > 0
        ? lookback
        : DEFAULT_CONFIG.settlementLookbackDays,
    calendarMonthsBack:
      Number.isInteger(monthsBack) && monthsBack > 0
        ? monthsBack
        : DEFAULT_CONFIG.calendarMonthsBack,
  };
}
