import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";
import { Scalar } from "@scalar/hono-api-reference";

import { createD1AuthRepository } from "./db/repositories/auth.repository";
import { createD1AiUsageRepository } from "./db/repositories/ai-usage.repository";
import { createD1BodyRepository } from "./db/repositories/body.repository";
import { createD1CatalogRepository } from "./db/repositories/catalog.repository";
import { createD1CoachRepository } from "./db/repositories/coach.repository";
import { createD1CoachChatRepository } from "./db/repositories/coach-chat.repository";
import { createD1HealthRepository } from "./db/repositories/health.repository";
import { createD1MissionRepository } from "./db/repositories/mission.repository";
import { createD1NutritionRepository } from "./db/repositories/nutrition.repository";
import { createD1OnboardingRepository } from "./db/repositories/onboarding.repository";
import { createD1RateLimitRepository } from "./db/repositories/rate-limit.repository";
import { createD1ReferralRepository } from "./db/repositories/referral.repository";
import { createD1ScheduleRepository } from "./db/repositories/schedule.repository";
import { createD1SubscriptionRepository } from "./db/repositories/subscription.repository";
import { createD1WeeklyReportRepository } from "./db/repositories/weekly-report.repository";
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
import { CloudflareFoodNutritionEstimator } from "./features/nutrition/scan/food-estimate.provider";
import { CloudflareMealNutritionReestimator } from "./features/nutrition/scan/meal-reestimation.provider";
import { R2MealPhotoStore } from "./features/nutrition/scan/meal-photo.store";
import { createOnboardingRoutes } from "./features/onboarding/onboarding.routes";
import { createCoachRoutes } from "./features/coach/coach.routes";
import { resolveCoachConfig } from "./features/coach/coach.config";
import { CloudflareCoachChatAiProvider } from "./features/coach/chat.ai.provider";
import { CoachChatContextBuilder } from "./features/coach/chat.context";
import { createBodyRoutes } from "./features/body/body.routes";
import { HealthSnapshotService } from "./features/health/health-snapshot.service";
import { createAnalysisRoutes } from "./features/analysis/analysis.routes";
import { resolveAnalysisConfig } from "./features/analysis/analysis.config";
import { createDashboardRoutes } from "./features/dashboard/dashboard.routes";
import { resolveDashboardConfig } from "./features/dashboard/dashboard.config";
import { createMissionsRoutes } from "./features/missions/missions.routes";
import { resolveMissionsConfig } from "./features/missions/missions.config";
import { createProfileRoutes } from "./features/profile/profile.routes";
import { ProgramService } from "./features/program/program.service";
import { createScheduleRoutes } from "./features/schedule/schedule.routes";
import { resolveScheduleConfig } from "./features/schedule/schedule.config";
import { CloudflareScheduleAiProvider } from "./features/schedule/schedule.ai.provider";
import { CloudflareScheduleMealAiProvider } from "./features/schedule/schedule-meal.ai.provider";
import { createWeeklyReportRoutes } from "./features/weekly-report/weekly-report.routes";
import { resolveWeeklyReportConfig } from "./features/weekly-report/weekly-report.config";
import { createBillingRoutes } from "./features/billing/billing.routes";
import { resolveBillingConfig } from "./features/billing/billing.config";
import { resolveSePayConfig } from "./features/billing/sepay";
import { BillingService } from "./features/billing/billing.service";
import { FeatureGuard } from "./features/billing/billing.guard";
import { resolveAiConfig } from "./features/ai/ai.config";
import { createAiRouter } from "./features/ai/ai.router";
import { AiGate } from "./features/ai/ai-gate";
import { createAiControlRoutes } from "./features/ai/ai-control.routes";
import { createD1AiControlRepository } from "./db/repositories/ai-control.repository";
import { requireDocsPassword } from "./middleware/docs-auth.middleware";
import { toErrorResponse } from "./middleware/error.middleware";
import { buildOpenApiDocument, withServer } from "./openapi/document";

const app = new Hono<{ Bindings: CloudflareBindings }>();

app.onError((error) => {
  // Internal errors are never exposed to the client.
  return toErrorResponse(error);
});

/**
 * The health endpoint.
 *
 * It intentionally reads no binding other than the optional version variables,
 * so a Worker without D1 or email bindings can still answer it. The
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

// The reference describes every route, so both of its pages need the
// password of `DOCS_PASSWORD`.
app.use("/openapi.json", requireDocsPassword());
app.use("/docs", requireDocsPassword());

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
            scopes: config.facebookScopes,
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
 * Build the router of the AI models for the current environment.
 *
 * The router is the only component that talks to Workers AI. It resolves the
 * cheapest model of the tier of the task, escalates when the answer is
 * unusable and records what every inference cost.
 *
 * The router is created per request so that the bindings and the secrets are
 * always resolved from the active environment.
 */
function buildAiRouter(env: CloudflareBindings) {
  return createAiRouter({
    ai: env.AI,
    config: resolveAiConfig(env as unknown as Record<string, unknown>),
    usageRepository: createD1AiUsageRepository(env.DB),
    gate: buildAiGate(env),
    now: () => new Date(),
  });
}

/**
 * Build the gate of the AI.
 *
 * The gate closes when an operator switched the AI off or when the spending
 * of the day reached `AI_DAILY_BUDGET_USD`.
 */
function buildAiGate(env: CloudflareBindings): AiGate {
  const config = resolveAiConfig(env as unknown as Record<string, unknown>);

  return new AiGate({
    controlRepository: createD1AiControlRepository(env.DB),
    usageRepository: createD1AiUsageRepository(env.DB),
    dailyBudgetUsd: config.dailyBudgetUsd,
    now: () => new Date(),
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

  const billingService = new BillingService({
    repository: createD1SubscriptionRepository(env.DB),
    config: resolveBillingConfig(env as unknown as Record<string, unknown>),
    now: () => new Date(),
    trialIdentity: buildTrialIdentity(env),
    claimSecret: config.sessionSecret,
  });

  return createOnboardingRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    repository: createD1OnboardingRepository(env.DB),
    now: () => new Date(),
    startTrial: async (userId: string) => {
      await billingService.startTrial(userId);
    },
    healthSnapshotService: buildHealthSnapshotService(env),
  });
}

/**
 * Build the guard of the paid features.
 *
 * The guard is the only place where a paid access is decided, so every route
 * that runs an AI feature shares the same instance and the same repository.
 */
function buildFeatureGuard(env: CloudflareBindings): FeatureGuard {
  return new FeatureGuard(
    new BillingService({
      repository: createD1SubscriptionRepository(env.DB),
      config: resolveBillingConfig(env as unknown as Record<string, unknown>),
      now: () => new Date(),
    }),
  );
}

/**
 * Build the recomputer of the materialized health state.
 *
 * The service is built per request, because it needs the Worker bindings.
 * Every event that changes the body or the diet calls it, so every screen of
 * the product reads the same numbers.
 */
function buildHealthSnapshotService(env: CloudflareBindings) {
  const scheduleConfig = resolveScheduleConfig(
    env as unknown as Record<string, unknown>,
  );

  return new HealthSnapshotService({
    repository: createD1HealthRepository(env.DB),
    onboardingRepository: createD1OnboardingRepository(env.DB),
    nutritionRepository: createD1NutritionRepository(env.DB),
    coachRepository: createD1CoachRepository(env.DB),
    bodyRepository: createD1BodyRepository(env.DB),
    now: () => new Date(),
    // The snapshot carries the local day of the user, so the report and the
    // weekly plan read the same day the user lives in.
    timeZone: () => scheduleConfig.defaultTimeZone,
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
    healthRepository: createD1HealthRepository(env.DB),
    healthSnapshotService: buildHealthSnapshotService(env),
    provider: new CloudflareNutritionVisionProvider(
      buildAiRouter(env),
      nutritionConfig,
    ),
    estimator: env.AI
      ? new CloudflareFoodNutritionEstimator(buildAiRouter(env))
      : null,
    reestimator: env.AI
      ? new CloudflareMealNutritionReestimator(buildAiRouter(env))
      : null,
    photoStore: env.FOOD_IMAGES
      ? new R2MealPhotoStore(env.FOOD_IMAGES)
      : null,
    // The catalog holds the images of the dishes of the curated library.
    catalogRepository: createD1CatalogRepository(env.DB),
    maxImageBytes: nutritionConfig.maxImageBytes,
    confidenceThreshold: nutritionConfig.visionConfidenceThreshold,
    now: () => new Date(),
    timeZone: resolveScheduleConfig(
      env as unknown as Record<string, unknown>,
    ).defaultTimeZone,
    guard: buildFeatureGuard(env),
  });
}

/**
 * Build the coach routes for the current environment.
 *
 * The coach routes read the session of the caller, so they share the
 * authentication repository with the authentication routes.
 */
function buildCoachRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);
  const coachConfig = resolveCoachConfig(
    env as unknown as Record<string, unknown>,
  );

  return createCoachRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    repository: createD1CoachRepository(env.DB),
    catalogRepository: createD1CatalogRepository(env.DB),
    healthRepository: createD1HealthRepository(env.DB),
    healthSnapshotService: buildHealthSnapshotService(env),
    chatAiProvider: env.AI
      ? new CloudflareCoachChatAiProvider(buildAiRouter(env))
      : null,
    chatRepository: createD1CoachChatRepository(env.DB),
    contextBuilder: new CoachChatContextBuilder({
      bodyRepository: createD1BodyRepository(env.DB),
      coachRepository: createD1CoachRepository(env.DB),
      nutritionRepository: createD1NutritionRepository(env.DB),
      onboardingRepository: createD1OnboardingRepository(env.DB),
      healthRepository: createD1HealthRepository(env.DB),
      now: () => new Date(),
    }),
    rateLimitContext: {
      repository: createD1RateLimitRepository(env.DB),
      secret: config.sessionSecret,
      now: () => new Date(),
    },
    now: () => new Date(),
    guard: buildFeatureGuard(env),
  });
}

/**
 * Build the profile routes for the current environment.
 *
 * The profile routes read the session of the caller and the answers of the
 * onboarding, so they share the authentication repository with the
 * authentication routes.
 */
function buildProfileRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);

  return createProfileRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    repository: createD1OnboardingRepository(env.DB),
    now: () => new Date(),
  });
}

/**
 * Build the body routes for the current environment.
 *
 * The body routes read the session of the caller, so they share the
 * authentication repository with the authentication routes.
 */function buildBodyRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);

  return createBodyRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    repository: createD1BodyRepository(env.DB),
    healthSnapshotService: buildHealthSnapshotService(env),
    now: () => new Date(),
  });
}

/**
 * Build the analysis routes for the current environment.
 *
 * The analysis reads the data of the owning domains, so it never stores a
 * second copy of it.
 */
function buildAnalysisRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);

  return createAnalysisRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    bodyRepository: createD1BodyRepository(env.DB),
    onboardingRepository: createD1OnboardingRepository(env.DB),
    nutritionRepository: createD1NutritionRepository(env.DB),
    coachRepository: createD1CoachRepository(env.DB),
    analysisConfig: resolveAnalysisConfig(
      env as unknown as Record<string, unknown>,
    ),
    now: () => new Date(),
    guard: buildFeatureGuard(env),
  });
}

/**
 * Build the dashboard routes for the current environment.
 *
 * The dashboard reads the data of the owning domains, so it never stores a
 * second copy of it.
 */
function buildDashboardRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);

  return createDashboardRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    bodyRepository: createD1BodyRepository(env.DB),
    onboardingRepository: createD1OnboardingRepository(env.DB),
    nutritionRepository: createD1NutritionRepository(env.DB),
    coachRepository: createD1CoachRepository(env.DB),
    missionRepository: createD1MissionRepository(env.DB),
    scheduleRepository: createD1ScheduleRepository(env.DB),
    dashboardConfig: resolveDashboardConfig(
      env as unknown as Record<string, unknown>,
    ),
    now: () => new Date(),
  });
}

/**
 * Build the missions routes for the current environment.
 *
 * The missions read the data of the owning domains, so they never store a
 * second copy of it.
 */
function buildMissionsRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);

  return createMissionsRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    repository: createD1MissionRepository(env.DB),
    onboardingRepository: createD1OnboardingRepository(env.DB),
    nutritionRepository: createD1NutritionRepository(env.DB),
    coachRepository: createD1CoachRepository(env.DB),
    bodyRepository: createD1BodyRepository(env.DB),
    missionsConfig: resolveMissionsConfig(
      env as unknown as Record<string, unknown>,
    ),
    now: () => new Date(),
  });
}

/**
 * Build the schedule routes for the current environment.
 *
 * The schedule reads the data of the owning domains, so it never stores a
 * second copy of it.
 */
function buildScheduleRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);
  const scheduleConfig = resolveScheduleConfig(
    env as unknown as Record<string, unknown>,
  );

  return createScheduleRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    repository: createD1ScheduleRepository(env.DB),
    onboardingRepository: createD1OnboardingRepository(env.DB),
    missionRepository: createD1MissionRepository(env.DB),
    coachRepository: createD1CoachRepository(env.DB),
    bodyRepository: createD1BodyRepository(env.DB),
    nutritionRepository: createD1NutritionRepository(env.DB),
    healthRepository: createD1HealthRepository(env.DB),
    program: new ProgramService({
      onboardingRepository: createD1OnboardingRepository(env.DB),
      catalogRepository: createD1CatalogRepository(env.DB),
    }),
    mealAiProvider: env.AI
      ? new CloudflareScheduleMealAiProvider(buildAiRouter(env))
      : null,
    aiProvider: env.AI
      ? new CloudflareScheduleAiProvider(buildAiRouter(env))
      : null,
    scheduleConfig,
    now: () => new Date(),
    guard: buildFeatureGuard(env),
  });
}

/**
 * Build the weekly report routes for the current environment.
 *
 * The weekly report reads the data of the owning domains, so it never stores
 * a second copy of it.
 */
function buildWeeklyReportRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);
  const weeklyReportConfig = resolveWeeklyReportConfig(
    env as unknown as Record<string, unknown>,
  );

  return createWeeklyReportRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    repository: createD1WeeklyReportRepository(env.DB),
    missionRepository: createD1MissionRepository(env.DB),
    onboardingRepository: createD1OnboardingRepository(env.DB),
    nutritionRepository: createD1NutritionRepository(env.DB),
    coachRepository: createD1CoachRepository(env.DB),
    bodyRepository: createD1BodyRepository(env.DB),
    healthRepository: createD1HealthRepository(env.DB),
    program: new ProgramService({
      onboardingRepository: createD1OnboardingRepository(env.DB),
      catalogRepository: createD1CatalogRepository(env.DB),
    }),
    weeklyReportConfig,
    guard: buildFeatureGuard(env),
    now: () => new Date(),
  });
}

/**
 * Build the subscription routes for the current environment.
 *
 * The subscription routes read the session of the caller, so they share the
 * authentication repository with the authentication routes.
 */
function buildBillingRoutes(env: CloudflareBindings) {
  const config = resolveAuthConfig(env as unknown as Record<string, unknown>);

  // SePay sends the customer back to the subscription page of the first
  // allowlisted web origin, which is the production web app.
  const webOrigin = config.webAllowedRedirects[0] ?? "https://web.aivo.website";

  return createBillingRoutes({
    config,
    authRepository: createD1AuthRepository(env.DB),
    repository: createD1SubscriptionRepository(env.DB),
    referralRepository: createD1ReferralRepository(env.DB),
    billingConfig: resolveBillingConfig(
      env as unknown as Record<string, unknown>,
    ),
    sepay: resolveSePayConfig(
      env as unknown as Record<string, unknown>,
      `${webOrigin}/profile/subscription`,
    ),
    trialIdentity: buildTrialIdentity(env),
    claimSecret: config.sessionSecret,
    now: () => new Date(),
  });
}

/**
 * Read what the trial of a user is bound to: the email of the account, the
 * emails and the identities of its OAuth providers.
 *
 * AIVO collects no phone number yet, so the phones come from the caller of
 * `startTrial` when a flow asks for one.
 */
function buildTrialIdentity(env: CloudflareBindings) {
  const authRepository = createD1AuthRepository(env.DB);

  return async (userId: string) => {
    const [user, identities] = await Promise.all([
      authRepository.findUserById(userId),
      authRepository.listIdentitiesByUser(userId),
    ]);

    return {
      emails: [user?.email ?? null, ...identities.map((entry) => entry.email)],
      phones: [],
      identities: identities.map((entry) => ({
        provider: entry.provider,
        providerUserId: entry.providerUserId,
      })),
    };
  };
}

/**
 * CORS is restricted to the allowlisted web origins.
 *
 * Credentials are allowed so that the web client can send the session cookie.
 */function createCors(allowedMethods: string[]): MiddlewareHandler<{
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
 * The coach routes use the same origin allowlist as the authentication
 * routes, because the web client authenticates with the session cookie.
 */
app.use("/coach", createCors(["GET", "PUT", "POST", "DELETE", "OPTIONS"]));
app.use("/coach/*", createCors(["GET", "PUT", "POST", "DELETE", "OPTIONS"]));

/**
 * The body and the analysis routes use the same origin allowlist as the
 * authentication routes, because the web client authenticates with the
 * session cookie.
 */
app.use("/body", createCors(["GET", "POST", "OPTIONS"]));
app.use("/body/*", createCors(["GET", "POST", "OPTIONS"]));

/**
 * The profile routes use the same origin allowlist as the authentication
 * routes, because the web client authenticates with the session cookie.
 */
app.use("/profile", createCors(["GET", "PUT", "OPTIONS"]));
app.use("/profile/*", createCors(["GET", "PUT", "OPTIONS"]));
app.use("/analysis", createCors(["GET", "OPTIONS"]));
app.use("/analysis/*", createCors(["GET", "OPTIONS"]));

/**
 * The dashboard routes use the same origin allowlist as the authentication
 * routes, because the web client authenticates with the session cookie.
 */
app.use("/dashboard", createCors(["GET", "OPTIONS"]));
app.use("/dashboard/*", createCors(["GET", "OPTIONS"]));

/**
 * The missions routes use the same origin allowlist as the authentication
 * routes, because the web client authenticates with the session cookie.
 */
app.use("/missions", createCors(["GET", "POST", "OPTIONS"]));
app.use("/missions/*", createCors(["GET", "POST", "OPTIONS"]));

/**
 * The schedule routes use the same origin allowlist as the authentication
 * routes, because the web client authenticates with the session cookie.
 */
app.use("/schedule", createCors(["GET", "POST", "PUT", "OPTIONS"]));
app.use("/schedule/*", createCors(["GET", "POST", "PUT", "OPTIONS"]));

/**
 * The weekly report routes use the same origin allowlist as the
 * authentication routes, because the web client authenticates with the
 * session cookie.
 */
app.use("/reports", createCors(["GET", "PUT", "OPTIONS"]));
app.use("/reports/*", createCors(["GET", "PUT", "OPTIONS"]));

/**
 * The subscription routes use the same origin allowlist as the
 * authentication routes, because the web client authenticates with the
 * session cookie.
 */
app.use("/billing", createCors(["GET", "POST", "OPTIONS"]));
app.use("/billing/*", createCors(["GET", "POST", "OPTIONS"]));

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

/**
 * The coach routes are mounted the same way.
 */
app.all("/coach", (c) => {
  const coachApp = buildCoachRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/coach/, "") || "/";
  const request = new Request(url, c.req.raw);
  return coachApp.fetch(request, c.env, c.executionCtx);
});

app.all("/coach/*", (c) => {
  const coachApp = buildCoachRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/coach/, "") || "/";
  const request = new Request(url, c.req.raw);
  return coachApp.fetch(request, c.env, c.executionCtx);
});

/**
 * The body routes are mounted the same way.
 */
app.all("/body", (c) => {
  const bodyApp = buildBodyRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/body/, "") || "/";
  const request = new Request(url, c.req.raw);
  return bodyApp.fetch(request, c.env, c.executionCtx);
});
app.all("/body/*", (c) => {
  const bodyApp = buildBodyRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/body/, "") || "/";
  const request = new Request(url, c.req.raw);
  return bodyApp.fetch(request, c.env, c.executionCtx);
});

/**
 * The profile routes are mounted the same way.
 */
app.all("/profile/*", (c) => {
  const profileApp = buildProfileRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/profile/, "") || "/";
  const request = new Request(url, c.req.raw);
  return profileApp.fetch(request, c.env, c.executionCtx);
});

/**
 * The analysis routes are mounted the same way.
 */
app.all("/analysis", (c) => {
  const analysisApp = buildAnalysisRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/analysis/, "") || "/";
  const request = new Request(url, c.req.raw);
  return analysisApp.fetch(request, c.env, c.executionCtx);
});

app.all("/analysis/*", (c) => {
  const analysisApp = buildAnalysisRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/analysis/, "") || "/";
  const request = new Request(url, c.req.raw);
  return analysisApp.fetch(request, c.env, c.executionCtx);
});

/**
 * The dashboard routes are mounted the same way.
 */
app.all("/dashboard", (c) => {
  const dashboardApp = buildDashboardRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/dashboard/, "") || "/";
  const request = new Request(url, c.req.raw);
  return dashboardApp.fetch(request, c.env, c.executionCtx);
});

app.all("/dashboard/*", (c) => {
  const dashboardApp = buildDashboardRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/dashboard/, "") || "/";
  const request = new Request(url, c.req.raw);
  return dashboardApp.fetch(request, c.env, c.executionCtx);
});

/**
 * The missions routes are mounted the same way.
 */
app.all("/missions", (c) => {
  const missionsApp = buildMissionsRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/missions/, "") || "/";
  const request = new Request(url, c.req.raw);
  return missionsApp.fetch(request, c.env, c.executionCtx);
});

app.all("/missions/*", (c) => {
  const missionsApp = buildMissionsRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/missions/, "") || "/";
  const request = new Request(url, c.req.raw);
  return missionsApp.fetch(request, c.env, c.executionCtx);
});

/**
 * The schedule routes are mounted the same way.
 */
app.all("/schedule", (c) => {
  const scheduleApp = buildScheduleRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/schedule/, "") || "/";
  const request = new Request(url, c.req.raw);
  return scheduleApp.fetch(request, c.env, c.executionCtx);
});

app.all("/schedule/*", (c) => {
  const scheduleApp = buildScheduleRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/schedule/, "") || "/";
  const request = new Request(url, c.req.raw);
  return scheduleApp.fetch(request, c.env, c.executionCtx);
});

/**
 * The weekly report routes are mounted the same way.
 */
app.all("/reports", (c) => {
  const reportsApp = buildWeeklyReportRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/reports/, "") || "/";
  const request = new Request(url, c.req.raw);
  return reportsApp.fetch(request, c.env, c.executionCtx);
});

app.all("/reports/*", (c) => {
  const reportsApp = buildWeeklyReportRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/reports/, "") || "/";
  const request = new Request(url, c.req.raw);
  return reportsApp.fetch(request, c.env, c.executionCtx);
});

/**
 * The subscription routes are mounted the same way.
 */
app.all("/billing", (c) => {
  const billingApp = buildBillingRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/billing/, "") || "/";
  const request = new Request(url, c.req.raw);
  return billingApp.fetch(request, c.env, c.executionCtx);
});

app.all("/billing/*", (c) => {
  const billingApp = buildBillingRoutes(c.env);
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/billing/, "") || "/";
  const request = new Request(url, c.req.raw);
  return billingApp.fetch(request, c.env, c.executionCtx);
});

/**
 * The internal switch of the AI.
 *
 * It is protected by the `AI_ADMIN_TOKEN` secret and carries no CORS header:
 * an operator calls it from a terminal, never from a browser.
 */
app.all("/internal/ai/*", (c) => {
  const config = resolveAiConfig(c.env as unknown as Record<string, unknown>);
  const controlApp = createAiControlRoutes({
    gate: buildAiGate(c.env),
    adminToken: config.adminToken,
  });
  const url = new URL(c.req.url);
  url.pathname = url.pathname.replace(/^\/internal\/ai/, "") || "/";
  const request = new Request(url, c.req.raw);
  return controlApp.fetch(request, c.env, c.executionCtx);
});

export default app;
