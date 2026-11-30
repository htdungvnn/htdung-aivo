/**
 * The API configuration.
 *
 * The base URL comes from the environment so the same build can point at a
 * local API or at the deployed one.
 */

const DEFAULT_API_URL = "http://localhost:8787";

export const apiBaseUrl = (): string => {
  const configured =
    process.env.EXPO_PUBLIC_API_URL ?? process.env.EXPO_PUBLIC_AIVO_API_URL;

  return (configured ?? DEFAULT_API_URL).replace(/\/$/, "");
};
