import type { AuthErrorCode } from "@aivo/types";

import { AuthError } from "../features/auth/auth.errors";

/**
 * The public shape of an authentication error response.
 */
export type AuthErrorBody = {
  error: {
    code: AuthErrorCode;
    message: string;
  };
};

/**
 * Build a JSON error response with the stable public error shape.
 */
export function errorResponse(code: AuthErrorCode, message: string, status: number): Response {
  const body: AuthErrorBody = { error: { code, message } };
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

/**
 * Map any thrown value onto a safe public error response.
 *
 * Internal failures never leak their message; they are reported as
 * `AUTH_INTERNAL_ERROR`.
 */
export function toErrorResponse(error: unknown): Response {
  if (error instanceof AuthError) {
    return errorResponse(error.code, error.message, error.status);
  }
  return errorResponse("AUTH_INTERNAL_ERROR", "Something went wrong. Please try again.", 500);
}