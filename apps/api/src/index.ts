import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";
import { Scalar } from "@scalar/hono-api-reference";

import { createD1AuthRepository } from "./db/repositories/auth.repository";
import { createD1NutritionRepository } from "./db/repositories/nutrition.repository";
import { createD1OnboardingRepository } from "./db/repositories/onboarding.repository";
import { createD1RateLimitRepository } from "./db/repositories/rate-limit.repository";
import { resolveAuthConfig } from "./features/auth/auth.config";
import {
  createAuthRoutes,
  createEmailService,
} from "./features/auth/auth.routes";
import { FacebookProvider } from "./features/auth/oauth/facebook.provider";
import { GoogleProvider } from "./features/auth/oauth/google.provider";
import { createNutritionRoutes } from "./features/nutrition/nutrition.routes";
import { resolveNutritionConfig } from "./features/nutrition/nutrition.config";
import { CloudflareNutritionVisionProvider } from "./features/nutrition/scan/cloudflare-vision.provider";
import { createOnboardingRoutes } from "./features/onboarding/onboarding.routes";
import { toErrorResponse } from "./middleware/error.middleware";
import { buildOpenApiDocument, withServer } from "./openapi/document";

const app = new Hono<{ Bindings: CloudflareBindings }>();

app.onError((error) => {
  // Internal errors are never exposed to the client.
  return toErrorResponse(error);
});

app.get("/message", (c) => {
  return c.text("Hello Hono!");
});

/**
 * The health endpoint.
 *
 * It intentionally reads no binding other than the optional version variables,
 * so a preview Worker without D1 or email bindings can still answer it. The
 * deployment pipeline uses the reported version to confirm that the live
 * Worker is the commit that was just released.
 */
app.get("/health", (c) => {
  const env = (c.env ?? {}) as unknown as Record<string, string | undefined>;

  return c.json({
    status: "ok",
    version: env["DEPLOY_VERSION"] ?? "unknown",
    environment: env["DEPLOY_ENVIRONMENT"] ?? "unknown",
  });
});

/**
 * The OpenAPI document of the API.
 *
 * The document is built from the route specifications of the features, so it
 * always describes the routes the Worker actually serves. The server of the
 * document is the URL of the request, so the "Try it" button of the reference
 * always calls the deployment the reader opened.
 */
let openApiDocument: Promise<Record<string, unknown>> | undefined;

app.get("/openapi.json", async (c) => {
  openApiDocument ??= buildOpenApiDocument();

  const origin = new URL(c.req.url).origin;

  return c.json(withServer(await openApiDocument, origin));
});

/**
 * The interactive API reference.
 *
 * The reference reads the document from `/openapi.json`, so there is only one
 * source of truth for the description of the API.
 */
app.get("/docs", Scalar({ url: "/openapi.json" }));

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
 * Build the onboarding routes for the current environment.
 *
 * The onboarding routes read the session of the caller, so they share the
 * authentication repository with the authentication routes.
 */
function buildOnboardingRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);

  return createOnboardingRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    repository: createD1OnboardingRepository(env.DB),
    now: () => new Date(),
  });
}

/**
 * Build the nutrition routes for the current environment.
 *
 * The nutrition routes read the session of the caller, so they share the
 * authentication repository with the authentication routes.
 */
function buildNutritionRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);
  const nutritionConfig = resolveNutritionConfig(
    env as unknown as Record<string, unknown>,
  );

  return createNutritionRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    repository: createD1NutritionRepository(env.DB),
    onboardingRepository: createD1OnboardingRepository(env.DB),
    provider: new CloudflareNutritionVisionProvider(env.AI, nutritionConfig),
    maxImageBytes: nutritionConfig.maxImageBytes,
    confidenceThreshold: nutritionConfig.visionConfidenceThreshold,
    now: () => new Date(),
  });
}

/**
 * CORS is restricted to the allowlisted web origins.
 *
 * Credentials are allowed so that the web client can send the session cookie.
 */
function createCors(allowedMethods: string[]): MiddlewareHandler<{
  Bindings: CloudflareBindings;
}> {
  return async (c, next) => {
    const config = resolveAuthConfig(
      c.env as unknown as Record<string, unknown>,
    );
    const origin = c.req.header("origin");
    const allowedOrigin =
      origin && config.webAllowedRedirects.includes(origin) ? origin : null;

    if (c.req.method === "OPTIONS") {
      const headers: Record<string, string> = {
        "access-control-allow-methods": allowedMethods.join(", "),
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
  };
}

app.use("/auth/*", createCors(["GET", "POST", "OPTIONS"]));

/**
 * The onboarding routes use the same origin allowlist as the authentication
 * routes, because the web client authenticates with the session cookie.
 */
app.use("/onboarding", createCors(["GET", "PUT", "POST", "OPTIONS"]));
app.use("/onboarding/*", createCors(["GET", "PUT", "POST", "OPTIONS"]));

/**
 * The nutrition routes use the same origin allowlist as the authentication
 * routes, because the web client authenticates with the session cookie.
 */
app.use("/nutrition", createCors(["GET", "PUT", "POST", "DELETE", "OPTIONS"]));
app.use(
  "/nutrition/*",
  createCors(["GET", "PUT", "POST", "DELETE", "OPTIONS"]),
);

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

/**
 * The onboarding routes are mounted the same way.
 */
app.all("/onboarding", (c) => {
  const onboardingApp = buildOnboardingRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/onboarding/, "") || "/";
  const request = new Request(url, c.req.raw);
  return onboardingApp.fetch(request, c.env, c.executionCtx);
});

app.all("/onboarding/*", (c) => {
  const onboardingApp = buildOnboardingRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/onboarding/, "") || "/";
  const request = new Request(url, c.req.raw);
  return onboardingApp.fetch(request, c.env, c.executionCtx);
});

/**
 * The nutrition routes are mounted the same way.
 */
app.all("/nutrition", (c) => {
  const nutritionApp = buildNutritionRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/nutrition/, "") || "/";
  const request = new Request(url, c.req.raw);
  return nutritionApp.fetch(request, c.env, c.executionCtx);
});

app.all("/nutrition/*", (c) => {
  const nutritionApp = buildNutritionRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/nutrition/, "") || "/";
  const request = new Request(url, c.req.raw);
  return nutritionApp.fetch(request, c.env, c.executionCtx);
});

export default app;
