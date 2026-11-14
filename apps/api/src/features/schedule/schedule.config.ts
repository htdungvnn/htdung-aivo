/**
 * The configuration of the schedule.
 *
 * The thresholds live in configuration and never inside a component or
 * inside a formula, so they can be tuned without touching the engine.
 */

/** The configuration of the schedule. */
export type ScheduleConfig = {
  /**
   * The timezone used when the client does not send one.
   *
   * AIVO is a Vietnam-first product, so the fallback is the timezone of
   * Vietnam and never the timezone of the server.
   */
  defaultTimeZone: string;
  /**
   * The number of days the schedule looks ahead.
   *
   * The week of the user is seven days: the endpoint never returns more
   * than a week, so the answer stays small.
   */
  horizonDays: number;
  /**
   * The number of minutes of the gap between two activities.
   *
   * The gap keeps the day breathable: two activities never start the minute
   * the previous one ends.
   */
  bufferMinutes: number;
  /**
   * The number of days the settlement looks back.
   *
   * The settlement only evaluates the days that ended, and this bound
   * protects the Worker when a user comes back after a long absence.
   */
  settlementLookbackDays: number;
  /**
   * The model that rewrites the wording of an explanation.
   *
   * The model never produces a time, a duration or a day: it only rewrites
   * the wording of the reason the deterministic engine calculated.
   */
  explanationModel: string;
  /**
   * The language the explanation is written in.
   *
   * AIVO is a Vietnam-first product, so the explanation is written in
   * Vietnamese unless the deployment says otherwise.
   */
  explanationLocale: "vi" | "en";
};

/** The configuration used when nothing is configured. */
const DEFAULT_CONFIG: ScheduleConfig = {
  defaultTimeZone: "Asia/Ho_Chi_Minh",
  horizonDays: 7,
  bufferMinutes: 5,
  settlementLookbackDays: 14,
  explanationModel: "@cf/meta/llama-3.1-8b-instruct",
  explanationLocale: "vi",
};

/**
 * Read the schedule configuration from the bindings of the Worker.
 *
 * The environment is unknown, so every read is defensive: a missing variable
 * falls back to the default instead of breaking the Worker.
 */
export function resolveScheduleConfig(
  env: Record<string, unknown>,
): ScheduleConfig {
  const text = (name: string, fallback: string): string => {
    const value = env[name];

    return typeof value === "string" && value.trim().length > 0
      ? value.trim()
      : fallback;
  };

  const number = (name: string, fallback: number): number => {
    const value = Number(env[name]);

    return Number.isInteger(value) && value > 0 ? value : fallback;
  };

  return {
    defaultTimeZone: text(
      "SCHEDULE_DEFAULT_TIMEZONE",
      DEFAULT_CONFIG.defaultTimeZone,
    ),
    horizonDays: number("SCHEDULE_HORIZON_DAYS", DEFAULT_CONFIG.horizonDays),
    bufferMinutes: number(
      "SCHEDULE_BUFFER_MINUTES",
      DEFAULT_CONFIG.bufferMinutes,
    ),
    settlementLookbackDays: number(
      "SCHEDULE_SETTLEMENT_LOOKBACK_DAYS",
      DEFAULT_CONFIG.settlementLookbackDays,
    ),
    explanationModel: text(
      "SCHEDULE_EXPLANATION_MODEL",
      DEFAULT_CONFIG.explanationModel,
    ),
    explanationLocale: text(
      "SCHEDULE_EXPLANATION_LOCALE",
      DEFAULT_CONFIG.explanationLocale,
    ) === "en"
      ? "en"
      : "vi",
  };
}
