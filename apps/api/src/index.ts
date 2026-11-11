import { Hono } from "hono";

import { createD1AuthRepository } from "./db/repositories/auth.repository";
import { createD1RateLimitRepository } from "./db/repositories/rate-limit.repository";
import { resolveAuthConfig } from "./features/auth/auth.config";
import { createAuthRoutes, createEmailService } from "./features/auth/auth.routes";
import { FacebookProvider } from "./features/auth/oauth/facebook.provider";
import { GoogleProvider } from "./features/auth/oauth/google.provider";
import { toErrorResponse } from "./middleware/error.middleware";

const app = new Hono<{ Bindings: CloudflareBindings }>();

app.onError((error) => {
  // Internal errors are never exposed to the client.
  return toErrorResponse(error);
});

app.get("/message", (c) => {
  return c.text("Hello Hono!");
});

/**
 * Build the authentication routes for the current environment.
 *
 * The routes are created per request so that the Worker bindings and secrets
 * are always resolved from the active environment.
 */
function buildAuthRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);

  const providers = {
    ...(config.googleClientId && config.googleClientSecret
      ? {
          google: new GoogleProvider({
            clientId: config.googleClientId,
            clientSecret: config.googleClientSecret,
          }),
        }
      : {}),
    ...(config.facebookClientId && config.facebookClientSecret
      ? {
          facebook: new FacebookProvider({
            clientId: config.facebookClientId,
            clientSecret: config.facebookClientSecret,
          }),
        }
      : {}),
  };

  return createAuthRoutes({
    config,
    repository: createD1AuthRepository(env.DB),
    rateLimitRepository: createD1RateLimitRepository(env.DB),
    emailService: createEmailService(env.EMAIL, config.emailFrom),
    providers,
    now: () => new Date(),
    allowedOrigins: config.webAllowedRedirects,
  });
}

/**
 * CORS is restricted to the allowlisted web origins.
 *
 * Credentials are allowed so that the web client can send the session cookie.
 */
app.use("/auth/*", async (c, next) => {
  const config = resolveAuthConfig(c.env as unknown as Record<string, unknown>);
  const origin = c.req.header("origin");
  const allowedOrigin = origin && config.webAllowedRedirects.includes(origin) ? origin : null;

  if (c.req.method === "OPTIONS") {
    const headers: Record<string, string> = {
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "Content-Type, Authorization",
      vary: "Origin",
    };
    if (allowedOrigin) {
      headers["access-control-allow-origin"] = allowedOrigin;
      headers["access-control-allow-credentials"] = "true";
    }
    return new Response(null, { status: 204, headers });
  }

  await next();

  if (allowedOrigin) {
    c.res.headers.set("access-control-allow-origin", allowedOrigin);
    c.res.headers.set("access-control-allow-credentials", "true");
    c.res.headers.set("vary", "Origin");
  }
});

/**
 * The authentication routes are mounted behind a delegating handler because
 * the routes need the Worker bindings, which are only available per request.
 */
app.all("/auth/*", (c) => {
  const authApp = buildAuthRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/auth/, "") || "/";
  const request = new Request(url, c.req.raw);
  return authApp.fetch(request, c.env, c.executionCtx);
});

export default app;
