/**
 * Email OTP issuance and verification.
 *
 * The plaintext code never leaves this module: it is hashed with the auth
 * secret before it is written to KV. KV holds the record with a TTL, so an
 * unused code expires on its own and no cleanup job is needed.
 */

import { emailSchema, normalizeEmail, otpCodeSchema } from "./auth.schema";

const OTP_TTL_SECONDS = 5 * 60;
const OTP_LENGTH = 6;
const MAX_VERIFICATION_ATTEMPTS = 5;

/** Fixed window rate limits. */
const RATE_LIMIT_WINDOW_SECONDS = 60 * 60;
const MAX_REQUESTS_PER_WINDOW = 5;
const MAX_VERIFY_ATTEMPTS_PER_WINDOW = 10;

export type OtpRecord = {
  hash: string;
  attempts: number;
};

export type OtpErrorReason =
  | "not_found"
  | "expired"
  | "mismatch"
  | "too_many_attempts"
  | "rate_limited";

export class OtpError extends Error {
  readonly reason: OtpErrorReason;

  constructor(reason: OtpErrorReason) {
    super(`OTP rejected: ${reason}`);
    this.name = "OtpError";
    this.reason = reason;
  }
}

export type RateLimiter = {
  /** Returns true when the request is allowed, false when it is rate limited. */
  consume: (key: string, limit: number, windowSeconds: number) => Promise<boolean>;
};

const randomDigits = (length: number): string => {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);

  let digits = "";

  for (const byte of bytes) {
    digits += String(byte % 10);
  }

  return digits;
};

const toHex = (buffer: ArrayBuffer): string =>
  Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

const otpKey = (email: string): string => `otp:${normalizeEmail(email)}`;
const requestLimitKey = (email: string): string =>
  `otp:req:${normalizeEmail(email)}`;
const verifyLimitKey = (email: string): string =>
  `otp:verify:${normalizeEmail(email)}`;

export const createOtpService = (
  kv: KVNamespace,
  secret: string,
  rateLimiter?: RateLimiter,
) => {
  const hashCode = async (code: string): Promise<string> => {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );

    const signature = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(code),
    );

    return toHex(signature);
  };

  /**
   * Creates a new code for the address, replacing any code that is still
   * pending. Returns the plaintext code so the caller can deliver it.
   */
  const issue = async (email: string): Promise<string> => {
    const code = randomDigits(OTP_LENGTH);
    const hash = await hashCode(code);

    await kv.put(
      otpKey(email),
      JSON.stringify({ hash, attempts: 0 } satisfies OtpRecord),
      { expirationTtl: OTP_TTL_SECONDS },
    );

    return code;
  };

  /**
   * Verifies a submitted code.
   *
   * A successful verification consumes the code, so the same code cannot be
   * replayed. A failed attempt increments the counter; once the limit is
   * reached the code is deleted and cannot be retried.
   */
  const verify = async (email: string, code: string): Promise<void> => {
    const key = otpKey(email);
    const raw = await kv.get(key);

    if (!raw) {
      throw new OtpError("not_found");
    }

    let record: OtpRecord;

    try {
      record = JSON.parse(raw) as OtpRecord;
    } catch {
      await kv.delete(key);
      throw new OtpError("not_found");
    }

    if (record.attempts >= MAX_VERIFICATION_ATTEMPTS) {
      await kv.delete(key);
      throw new OtpError("too_many_attempts");
    }

    const submitted = await hashCode(code);

    if (submitted !== record.hash) {
      const attempts = record.attempts + 1;

      if (attempts >= MAX_VERIFICATION_ATTEMPTS) {
        await kv.delete(key);
      } else {
        await kv.put(
          key,
          JSON.stringify({ hash: record.hash, attempts } satisfies OtpRecord),
          { expirationTtl: OTP_TTL_SECONDS },
        );
      }

      throw new OtpError("mismatch");
    }

    await kv.delete(key);
  };

  /**
   * Guards the request endpoint against OTP flooding.
   *
   * When no rate limiter is configured the check is a no-op, which keeps the
   * service usable in isolation.
   */
  const checkRequestAllowed = async (
    email: string,
    identifier: string,
  ): Promise<void> => {
    if (!rateLimiter) {
      return;
    }

    const allowed = await rateLimiter.consume(
      `otp-request:${normalizeEmail(email)}:${identifier}`,
      MAX_REQUESTS_PER_WINDOW,
      RATE_LIMIT_WINDOW_SECONDS,
    );

    if (!allowed) {
      throw new OtpError("rate_limited");
    }
  };

  const checkVerifyAllowed = async (
    email: string,
    identifier: string,
  ): Promise<void> => {
    if (!rateLimiter) {
      return;
    }

    const allowed = await rateLimiter.consume(
      `otp-verify:${normalizeEmail(email)}:${identifier}`,
      MAX_VERIFY_ATTEMPTS_PER_WINDOW,
      RATE_LIMIT_WINDOW_SECONDS,
    );

    if (!allowed) {
      throw new OtpError("rate_limited");
    }
  };

  return {
    issue,
    verify,
    checkRequestAllowed,
    checkVerifyAllowed,
    emailSchema,
    otpCodeSchema,
  };
};

export type OtpService = ReturnType<typeof createOtpService>;

export {
  OTP_TTL_SECONDS,
  MAX_VERIFICATION_ATTEMPTS,
  RATE_LIMIT_WINDOW_SECONDS,
  MAX_REQUESTS_PER_WINDOW,
  MAX_VERIFY_ATTEMPTS_PER_WINDOW,
};
