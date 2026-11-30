/**
 * The Cloudflare resources and context the auth module depends on.
 */

import type { AuthVariables } from "../../middleware/auth.middleware";

export type AuthBindings = {
  /** D1 database holding the `users` table. */
  DB: D1Database;
  /** KV namespace holding the pending OTPs and the rate-limit counters. */
  AUTH_OTP: KVNamespace;
  /** Secret used to sign the access tokens and to hash the OTP codes. */
  AUTH_SECRET: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  FACEBOOK_APP_ID?: string;
  FACEBOOK_APP_SECRET?: string;
  /** The address the OTP emails are sent from. */
  AUTH_EMAIL_FROM?: string;
  /** Cloudflare Email binding used to deliver the OTP. */
  SEND_EMAIL?: SendEmail;
  /**
   * The comma separated list of origins the browser is allowed to call the
   * API from. A deployed API sets it to its own web app.
   */
  ALLOWED_ORIGINS?: string;
};

export type AuthEnv = {
  Bindings: AuthBindings & {
    ASSETS: Fetcher;
  };
  Variables: AuthVariables["Variables"];
};
