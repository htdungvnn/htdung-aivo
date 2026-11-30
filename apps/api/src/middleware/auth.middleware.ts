/**
 * Authentication middleware.
 *
 * The middleware proves who the caller is. It never decides what the caller
 * may do: authorization is a separate concern that belongs to the route
 * that owns the resource.
 */

import type { Env, MiddlewareHandler } from "hono";

import { extractBearerToken } from "../modules/auth/auth.token";

export type AuthUser = {
  id: string;
};

export type AuthVariables = {
  Variables: {
    user: AuthUser;
  };
};

/** The environment the auth middleware expects: the app bindings plus the
 *  `user` variable it sets on the context. */
export type AuthContextEnv = Env & AuthVariables;

export type TokenVerifier<B> = (
  token: string,
  env: B,
) => Promise<{ sub: string }>;

export type AuthMiddlewareOptions<B> = {
  verifyToken: TokenVerifier<B>;
};

const unauthorized = () => ({
  error: {
    code: "UNAUTHORIZED",
    message: "Authentication required",
  },
});

/**
 * Extracts the bearer token, verifies it and stores the caller identity on
 * the context.
 *
 * A missing or invalid token produces a 401. The error body never echoes
 * the reason, so it does not tell an attacker whether a token was expired or
 * merely forged.
 */
export const requireAuth = <E extends AuthContextEnv>(
  options: AuthMiddlewareOptions<E["Bindings"]>,
): MiddlewareHandler<E> => {
  return async (c, next) => {
    const token = extractBearerToken(c.req.header("authorization"));

    if (!token) {
      return c.json(unauthorized(), 401);
    }

    try {
      const claims = await options.verifyToken(token, c.env);

      c.set("user", { id: claims.sub });
    } catch {
      return c.json(unauthorized(), 401);
    }

    await next();
  };
};
