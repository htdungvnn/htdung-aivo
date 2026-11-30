/**
 * The CORS configuration.
 *
 * The web client runs on its own origin, so the API has to allow the
 * browser to call it. Only the origins on the allowlist are accepted: a
 * wildcard would let any site read the responses of an authenticated
 * request.
 */

import { cors } from "hono/cors";
import type { Context, MiddlewareHandler, Next } from "hono";

import type { AuthEnv } from "../modules/auth/auth.types";

/**
 * The origins that are always allowed.
 *
 * They are the local development origins and the production web app. A
 * deployed API can narrow the list down with the ALLOWED_ORIGINS binding.
 */
const LOCAL_ORIGINS = [
  "http://localhost:8788",
  "http://localhost:8081",
  "https://aivo.website",
];

/**
 * Builds the allowlist from the binding and the local defaults.
 */
const allowedOrigins = (configured: string | undefined): string[] => {
  const origins = (configured ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return origins.length > 0 ? origins : LOCAL_ORIGINS;
};

/**
 * Resolves the origin of a request against the allowlist.
 *
 * An origin that is not on the list resolves to null, so the response
 * carries no allow header and the browser blocks it.
 */
const resolveOrigin = (origin: string, c: Context<AuthEnv>): string | null =>
  allowedOrigins(c.env.ALLOWED_ORIGINS).includes(origin) ? origin : null;

/**
 * The middleware that answers the preflight request and marks the allowed
 * responses.
 */
export const corsMiddleware = (): MiddlewareHandler<AuthEnv> =>
  async (c: Context<AuthEnv>, next: Next) =>
    cors({
      origin: resolveOrigin,
      allowHeaders: ["Content-Type", "Authorization"],
      allowMethods: ["GET", "POST", "OPTIONS"],
      credentials: true,
      maxAge: 86400,
    })(c, next);
