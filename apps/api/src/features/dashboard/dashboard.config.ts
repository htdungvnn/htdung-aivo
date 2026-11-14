/**
 * The configuration of the dashboard feature.
 *
 * The thresholds live in configuration and never inside a component or inside
 * a formula, so they can be tuned without touching the engine.
 */

/** The configuration of the dashboard feature. */
export type DashboardConfig = {
  /**
   * The timezone used when the client does not send one.
   *
   * AIVO is a Vietnam-first product, so the fallback is the timezone of
   * Vietnam and never the timezone of the server.
   */
  defaultTimeZone: string;
  /** The maximum number of insights the dashboard shows. */
  insightLimit: number;
};

/** The configuration used when nothing is configured. */
const DEFAULT_CONFIG: DashboardConfig = {
  defaultTimeZone: "Asia/Ho_Chi_Minh",
  insightLimit: 3,
};

/**
 * Read the dashboard configuration from the bindings of the Worker.
 *
 * The environment is unknown, so every read is defensive: a missing variable
 * falls back to the default instead of breaking the Worker.
 */
export function resolveDashboardConfig(
  env: Record<string, unknown>,
): DashboardConfig {
  const text = (name: string, fallback: string): string => {
    const value = env[name];

    return typeof value === "string" && value.trim().length > 0
      ? value.trim()
      : fallback;
  };

  const limit = Number(env["DASHBOARD_INSIGHT_LIMIT"]);

  return {
    defaultTimeZone: text(
      "DASHBOARD_DEFAULT_TIMEZONE",
      DEFAULT_CONFIG.defaultTimeZone,
    ),
    insightLimit:
      Number.isInteger(limit) && limit > 0
        ? limit
        : DEFAULT_CONFIG.insightLimit,
  };
}
