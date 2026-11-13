import type { Context } from "hono";

import type { AuthRepository } from "../db/types";
import { AuthError } from "../features/auth/auth.errors";
import { SessionService } from "../features/auth/session.service";
import { errorResponse } from "./error.middleware";

/** The authenticated context available to protected route handlers. */
export type AuthContext = {
  userId: string;
  sessionId: string;
};

/** The Hono variables added by the authentication middleware. */
export type AuthVariables = {
  auth: AuthContext;
};

export type AuthMiddlewareOptions = {
  repository: AuthRepository;
  sessionSecret: string;
  sessionTtlMinutes: number;
  now: () => Date;
  /** The cookie name used to read the web session. */
  cookieName: string;
};

/**
 * Read the session credential from the request.
 *
 * The `Authorization: Bearer` header takes precedence so that the mobile
 * client can use a token from secure storage.
 */
export function readSessionToken(
  c: Context,
  cookieName: string,
): string | null {
  const header = c.req.header("authorization");
  if (header && header.toLowerCase().startsWith("bearer ")) {
    const token = header.slice("bearer ".length).trim();
    if (token.length > 0) {
      return token;
    }
  }

  const cookieHeader = c.req.header("cookie");
  if (!cookieHeader) {
    return null;
  }
  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === cookieName) {
      const value = rest.join("=").trim();
      if (value.length > 0) {
        return decodeURIComponent(value);
      }
    }
  }
  return null;
}

/**
 * Authenticate the caller.
 *
 * Authentication and authorization are separate concerns: this middleware only
 * establishes who the caller is. Resource ownership is checked by the service
 * layer using this context, never a client supplied identifier.
 */
export async function requireAuth(
  c: Context,
  options: AuthMiddlewareOptions,
): Promise<Response | undefined> {
  const token = readSessionToken(c, options.cookieName);
  if (!token) {
    return errorResponse("SESSION_INVALID", "Authentication is required.", 401);
  }

  const sessions = new SessionService({
    config: {
      sessionSecret: options.sessionSecret,
      sessionTtlMinutes: options.sessionTtlMinutes,
    },
    repository: options.repository,
    now: options.now,
  });

  try {
    const { user, session } = await sessions.validate(token);
    c.set("auth", { userId: user.id, sessionId: session.id });
    return undefined;
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.code, error.message, 401);
    }
    return errorResponse(
      "AUTH_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  }
}

/**
 * Read the authenticated context from a route handler.
 *
 * @throws AuthError when the request is not authenticated.
 */
export function getAuthContext(
  c: Context<{ Variables: AuthVariables }>,
): AuthContext {
  const auth = c.get("auth");
  if (!auth) {
    throw new AuthError("SESSION_INVALID", "Authentication is required.", 401);
  }
  return auth;
}
