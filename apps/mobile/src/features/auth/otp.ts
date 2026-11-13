import { emailSchema, otpCodeSchema } from "@aivo/validation";

import { OTP_LENGTH } from "./constants";

/**
 * OTP input helpers.
 *
 * The app never generates or verifies a code locally; it only validates the
 * shape of what the user typed so the API is not called with obviously
 * invalid input.
 */

/**
 * Validate an email address for the sign-in form.
 *
 * @returns An error message, or `null` when the address is valid.
 */
export function validateEmail(email: string): string | null {
  const result = emailSchema.safeParse(email);
  return result.success
    ? null
    : (result.error.issues[0]?.message ?? "Invalid email address.");
}

/**
 * Validate a verification code.
 *
 * @returns An error message, or `null` when the code is valid.
 */
export function validateOtpCode(code: string): string | null {
  const result = otpCodeSchema.safeParse(code);
  return result.success
    ? null
    : (result.error.issues[0]?.message ?? "Invalid verification code.");
}

/**
 * Keep only the digits of an OTP input and cap it at the expected length.
 */
export function sanitizeOtpInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, OTP_LENGTH);
}

/**
 * Distribute a pasted code across the individual input fields.
 *
 * @returns The digits to distribute, capped at the expected length.
 */
export function splitPastedCode(value: string): string[] {
  return sanitizeOtpInput(value).split("");
}
