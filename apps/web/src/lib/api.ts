import type { ApiErrorCode } from "@aivo/types";

/**
 * Remove the trailing slashes of a base url.
 *
 * The base url comes from an environment variable that a human writes, so it
 * may end with a slash. A path is then appended to it, and `https://host/` plus
 * `/nutrition/today` would become `https://host//nutrition/today`, which the
 * Worker answers with a 404.
 */
export function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

/**
 * The public API base URL.
 *
 * The web app never talks to the database directly; it only calls the AIVO
 * API.
 */
export const API_BASE_URL = normalizeBaseUrl(
  process.env["NEXT_PUBLIC_AIVO_API_URL"] ?? "http://localhost:8787",
);

/**
 * The error thrown when the API returns a non-2xx response.
 */
export class ApiError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 *
 * Unknown failures are reported with the given fallback code so that the
 * client never depends on the server's internal error format.
 */
export async function toApiError(
  response: Response,
  fallbackCode: ApiErrorCode = "ONBOARDING_INTERNAL_ERROR",
): Promise<ApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;
    if (typeof code === "string" && typeof message === "string") {
      return new ApiError(code as ApiErrorCode, message);
    }
  } catch {
    // Fall through to the generic error below.
  }
  return new ApiError(fallbackCode, "Something went wrong. Please try again.");
}
