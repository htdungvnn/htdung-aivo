/**
 * Auth route registration.
 *
 * The service is created per request because it binds to the request-scoped
 * Cloudflare resources (D1 and KV).
 */

import type { OpenAPIHono } from "@hono/zod-openapi";

import {
  requireAuth,
  type AuthVariables,
} from "../../middleware/auth.middleware";
import { createEmailSender } from "./auth.email";
import { createKvRateLimiter } from "./auth.rate-limit";
import {
  facebookLoginRoute,
  googleLoginRoute,
  meRoute,
  requestOtpRoute,
  verifyOtpRoute,
} from "./auth.routes";
import { AuthError, createAuthService } from "./auth.service";
import type { AuthBindings, AuthEnv } from "./auth.types";

export type { AuthBindings, AuthEnv };

export type AuthApp = OpenAPIHono<AuthEnv, AuthVariables>;

const errorResponse = (
  code: string,
  message: string,
  status: 400 | 401 | 429,
) => ({
  error: { code, message },
});

/**
 * Identifies the caller for rate limiting.
 *
 * The Cloudflare header is trusted only because it is set by Cloudflare
 * itself and the Worker is not reachable directly.
 */
const clientIdentifier = (c: {
  req: { header: (name: string) => string | undefined };
}): string => c.req.header("cf-connecting-ip") ?? "unknown";

const sessionPayload = (session: {
  accessToken: string;
  expiresIn: number;
  user: {
    id: string;
    email: string | null;
    name: string | null;
    avatarUrl: string | null;
  };
}) => ({
  accessToken: session.accessToken,
  expiresIn: session.expiresIn,
  user: {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    avatarUrl: session.user.avatarUrl,
  },
});

const createService = (env: AuthBindings) =>
  createAuthService({
    db: env.DB,
    kv: env.AUTH_OTP,
    secret: env.AUTH_SECRET,
    rateLimiter: createKvRateLimiter(env.AUTH_OTP),
    providerConfig: {
      googleClientId: env.GOOGLE_CLIENT_ID,
      googleClientSecret: env.GOOGLE_CLIENT_SECRET,
      facebookAppId: env.FACEBOOK_APP_ID,
      facebookAppSecret: env.FACEBOOK_APP_SECRET,
    },
    emailSender:
      env.SEND_EMAIL && env.AUTH_EMAIL_FROM
        ? createEmailSender(env.SEND_EMAIL, env.AUTH_EMAIL_FROM)
        : undefined,
  });

export const registerAuthRoutes = <T extends AuthApp>(app: T): T => {
  app.openapi(requestOtpRoute, async (c) => {
    const { email } = c.req.valid("json");

    try {
      await createService(c.env).requestOtp(email, clientIdentifier(c));
    } catch (error) {
      if (error instanceof AuthError && error.reason === "rate_limited") {
        return c.json(
          errorResponse(
            "RATE_LIMITED",
            "Too many requests. Try again later.",
            429,
          ),
          429,
        );
      }

      throw error;
    }

    return c.json({ sent: true }, 200);
  });

  app.openapi(verifyOtpRoute, async (c) => {
    const { email, code } = c.req.valid("json");

    try {
      const session = await createService(c.env).verifyOtp(
        email,
        code,
        clientIdentifier(c),
      );

      return c.json(sessionPayload(session), 200);
    } catch (error) {
      if (error instanceof AuthError) {
        if (error.reason === "rate_limited") {
          return c.json(
            errorResponse(
              "RATE_LIMITED",
              "Too many attempts. Try again later.",
              429,
            ),
            429,
          );
        }

        return c.json(
          errorResponse("OTP_INVALID", "The code is invalid or expired.", 401),
          401,
        );
      }

      throw error;
    }
  });

  /**
   * Signs a user in with a provider credential.
   *
   * It returns either the session payload or an error tuple, so the route
   * stays responsible for turning the outcome into a response.
   */
  const providerLogin = async (
    env: AuthBindings,
    provider: "google" | "facebook",
    credential: string,
  ): Promise<
    | { ok: true; session: ReturnType<typeof sessionPayload> }
    | { ok: false; status: 400 | 401; code: string; message: string }
  > => {
    try {
      const session = await createService(env).signInWithProvider(
        provider,
        credential,
      );

      return { ok: true, session: sessionPayload(session) };
    } catch (error) {
      if (error instanceof AuthError) {
        if (error.reason === "provider_not_configured") {
          return {
            ok: false,
            status: 400,
            code: "PROVIDER_UNAVAILABLE",
            message: "This sign-in method is not available.",
          };
        }

        return {
          ok: false,
          status: 401,
          code: "INVALID_CREDENTIAL",
          message: "The credential could not be verified.",
        };
      }

      throw error;
    }
  };

  app.openapi(googleLoginRoute, async (c) => {
    const { credential } = c.req.valid("json");
    const result = await providerLogin(c.env, "google", credential);

    if (!result.ok) {
      return c.json(
        errorResponse(result.code, result.message, result.status),
        result.status,
      );
    }

    return c.json(result.session, 200);
  });

  app.openapi(facebookLoginRoute, async (c) => {
    const { credential } = c.req.valid("json");
    const result = await providerLogin(c.env, "facebook", credential);

    if (!result.ok) {
      return c.json(
        errorResponse(result.code, result.message, result.status),
        result.status,
      );
    }

    return c.json(result.session, 200);
  });

  app.use(
    "/auth/me",
    requireAuth<AuthEnv>({
      verifyToken: async (token, env) =>
        createService(env).verifyAccessToken(token),
    }),
  );

  app.openapi(meRoute, async (c) => {
    const user = await createService(c.env).getUser(c.get("user").id);

    return c.json(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
      },
      200,
    );
  });

  return app;
};
