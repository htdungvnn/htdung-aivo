import { z } from "@hono/zod-openapi";

/**
 * Normalizes an email address for storage and lookup.
 *
 * The whole address is lowercased, so `User@Example.com` and
 * `user@example.com` always resolve to the same account.
 */
export const normalizeEmail = (email: string): string =>
  email.trim().toLowerCase();

export const emailSchema = z
  .string()
  .trim()
  .min(3)
  .max(254)
  .email()
  .openapi({ example: "user@example.com" });

export const otpCodeSchema = z
  .string()
  .regex(/^\d{6}$/, "The code must be 6 digits")
  .openapi({ example: "123456" });

export const idParamSchema = z.object({
  id: z.string().min(1),
});
