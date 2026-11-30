/**
 * The API configuration.
 *
 * The base URL comes from the environment so the same build can point at a
 * local API or at the deployed one.
 */

/**
 * The deployed API.
 *
 * A production build reaches the real API. A development build falls back
 * to the local worker, so a fresh checkout talks to `wrangler dev` without
 * any configuration.
 */
const PRODUCTION_API_URL = "https://api.aivo.website";
const LOCAL_API_URL = "http://localhost:8787";

export const apiBaseUrl = (): string => {
  const configured =
    process.env.NEXT_PUBLIC_API_URL ?? process.env.NEXT_PUBLIC_AIVO_API_URL;

  if (configured) {
    return configured.replace(/\/$/, "");
  }

  const isProduction = process.env.NODE_ENV === "production";

  return isProduction ? PRODUCTION_API_URL : LOCAL_API_URL;
};
