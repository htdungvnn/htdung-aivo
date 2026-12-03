import { z } from "zod";

/**
 * Normalize an email address for storage and lookup.
 *
 * Normalization must happen before any comparison, lookup or rate-limit
 * bucketing so that `User@Example.com` and `user@example.com` are treated as
 * the same account.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** A validated, normalized email address. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Invalid email address"));

/** OTP codes are exactly 6 digits. */
export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Invalid verification code");

/** Body of `POST /auth/email/otp/request`. */
export const requestOtpSchema = z.object({
  email: emailSchema,
});

/** The client that performs the authentication. */
export const authClientSchema = z.enum(["web", "mobile"]);

/** Body of `POST /auth/email/otp/verify`. */
export const verifyOtpSchema = z.object({
  email: emailSchema,
  code: otpCodeSchema,
  /**
   * The client performing the verification.
   *
   * `mobile` clients receive the session token in the response body because
   * they cannot use an HttpOnly cookie. `web` clients rely on the cookie.
   */
  client: authClientSchema.optional(),
});

/** Body of `POST /auth/session/exchange`. */
export const exchangeCodeSchema = z.object({
  code: z.string().trim().min(1, "Invalid code"),
});

export type RequestOtpRequest = z.infer<typeof requestOtpSchema>;
export type VerifyOtpRequest = z.infer<typeof verifyOtpSchema>;
export type ExchangeCodeRequest = z.infer<typeof exchangeCodeSchema>;

export * from "./analysis";
export * from "./body";
export * from "./copy";
export * from "./date-range";
export * from "./onboarding";
export * from "./profile";
export * from "./nutrition";
export * from "./coach";
export * from "./dashboard";
export * from "./missions";
export * from "./schedule";
export * from "./subscription";
export * from "./weekly-report";
export * from "./responses";
export * from "./timezone";
