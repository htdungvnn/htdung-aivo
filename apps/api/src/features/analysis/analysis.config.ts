/**
 * The configuration of the analysis feature.
 *
 * The thresholds live in configuration and never inside a component or inside
 * a formula, so they can be tuned without touching the engine.
 */

/** The configuration of the analysis feature. */
export type AnalysisConfig = {
  /**
   * The timezone used when the client does not send one.
   *
   * AIVO is a Vietnam-first product, so the fallback is the timezone of
   * Vietnam and never the timezone of the server.
   */
  defaultTimeZone: string;
  /** The maximum number of insights the overview returns. */
  overviewInsightLimit: number;
  /**
   * The share of the period a day must carry a measurement before the
   * completeness of the data is considered good.
   */
  completenessTarget: number;
};

/** The configuration used when nothing is configured. */
const DEFAULT_CONFIG: AnalysisConfig = {
  defaultTimeZone: "Asia/Ho_Chi_Minh",
  overviewInsightLimit: 5,
  completenessTarget: 0.7,
};

/**
 * Read the analysis configuration from the bindings of the Worker.
 *
 * The environment is unknown, so every read is defensive: a missing variable
 * falls back to the default instead of breaking the Worker.
 */
export function resolveAnalysisConfig(
  env: Record<string, unknown>,
): AnalysisConfig {
  const text = (name: string, fallback: string): string => {
    const value = env[name];

    return typeof value === "string" && value.trim().length > 0
      ? value.trim()
      : fallback;
  };

  const limit = Number(env["ANALYSIS_OVERVIEW_INSIGHT_LIMIT"]);
  const completeness = Number(env["ANALYSIS_COMPLETENESS_TARGET"]);

  return {
    defaultTimeZone: text(
      "ANALYSIS_DEFAULT_TIMEZONE",
      DEFAULT_CONFIG.defaultTimeZone,
    ),
    overviewInsightLimit:
      Number.isInteger(limit) && limit > 0
        ? limit
        : DEFAULT_CONFIG.overviewInsightLimit,
    completenessTarget:
      Number.isFinite(completeness) && completeness > 0 && completeness <= 1
        ? completeness
        : DEFAULT_CONFIG.completenessTarget,
  };
}
