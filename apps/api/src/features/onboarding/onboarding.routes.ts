import { Hono } from "hono";
import {
  onboardingDraftRequestSchema,
  onboardingCompleteResponseSchema,
  onboardingStateResponseSchema,
} from "@aivo/validation";
import { resolver } from "hono-openapi";

import type { OnboardingRepository } from "../../db/types";
import { getAuthContext, requireAuth } from "../../middleware/auth.middleware";
import type { AuthVariables } from "../../middleware/auth.middleware";
import { errorResponse } from "../../middleware/error.middleware";
import { errorResponses, jsonResponse } from "../../openapi/components";
import {
  registerRoutes,
  SESSION_SECURITY,
  type RouteSpecification,
} from "../../openapi/route-spec";

import type { AuthConfig } from "../auth/auth.config";
import type { AuthRepository } from "../../db/types";
import type { HealthSnapshotRecomputer } from "../health/health-snapshot.recomputer";
import { OnboardingError } from "./onboarding.errors";
import { OnboardingService } from "./onboarding.service";
import { PlanService } from "./plan.service";

export type OnboardingRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: OnboardingRepository;
  now: () => Date;
  /**
   * The start of the trial of AIVO Pro.
   *
   * The onboarding starts the trial when it completes, so the option is
   * optional: a deployment without billing keeps the onboarding untouched.
   */
  startTrial?: (userId: string) => Promise<void>;
  /**
   * The recomputer of the materialized health state.
   *
   * The onboarding is an event like any other: it writes the plan, so the
   * state of the user is materialized at that moment. The option is optional:
   * a deployment without the health feature keeps the onboarding untouched.
   */
  healthSnapshotService?: HealthSnapshotRecomputer | null;
};

/** The environment of the onboarding routes. */
type OnboardingEnv = { Variables: AuthVariables };

/**
 * The dependencies of the onboarding routes.
 *
 * The services are built per request, because they need the Worker bindings.
 */
export type OnboardingRouteDependencies = {
  service: OnboardingService;
  authOptions: {
    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
};

/**
 * The routes of the onboarding feature.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const ONBOARDING_ROUTES: RouteSpecification<
  OnboardingEnv,
  OnboardingRouteDependencies
>[] = [
  /**
   * Read the onboarding state of the signed-in user.
   */
  {
    method: "get",
    path: "/",
    spec: {
      operationId: "readOnboarding",
      summary: "Read the onboarding state",
      description:
        "Returns the status of the onboarding, the step to continue from and the answers that were saved so far.",
      tags: ["Onboarding"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The onboarding state.",
          onboardingStateResponseSchema,
        ),
        401: errorResponses[401],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);
      const state = await deps.service.getState(auth.userId);

      return c.json(state);
    },
  },

  /**
   * Save a draft of the onboarding answers.
   */
  {
    method: "put",
    path: "/",
    spec: {
      operationId: "saveOnboardingDraft",
      summary: "Save the onboarding answers",
      description:
        "Saves the answers of the current step. The answers are merged into the saved profile, so a client that only sends the current step never erases the earlier answers.",
      tags: ["Onboarding"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(onboardingDraftRequestSchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The saved onboarding state.",
          onboardingStateResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        409: errorResponses[409],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const parsed = onboardingDraftRequestSchema.safeParse(
        await c.req.json().catch(() => null),
      );
      if (!parsed.success) {
        return errorResponse(
          "INVALID_REQUEST",
          "Some of your answers are not valid.",
          400,
        );
      }

      const auth = getAuthContext(c);

      try {
        const state = await deps.service.saveDraft(auth.userId, parsed.data);
        return c.json(state);
      } catch (error) {
        if (error instanceof OnboardingError) {
          return errorResponse(error.code, error.message, error.status);
        }
        return errorResponse(
          "ONBOARDING_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },

  /**
   * Let the user continue the onboarding later.
   *
   * The answers stay saved, so the flow can be resumed at any time.
   */
  {
    method: "post",
    path: "/dismiss",
    spec: {
      operationId: "dismissOnboarding",
      summary: "Continue the onboarding later",
      description:
        "Marks the onboarding as postponed. The answers stay saved, so the user can resume the flow at any time.",
      tags: ["Onboarding"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The updated onboarding state.",
          onboardingStateResponseSchema,
        ),
        401: errorResponses[401],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      try {
        const state = await deps.service.dismiss(auth.userId);
        return c.json(state);
      } catch (error) {
        if (error instanceof OnboardingError) {
          return errorResponse(error.code, error.message, error.status);
        }
        return errorResponse(
          "ONBOARDING_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },

  /**
   * Complete the onboarding and generate the initial plan.
   */
  {
    method: "post",
    path: "/complete",
    spec: {
      operationId: "completeOnboarding",
      summary: "Complete the onboarding",
      description:
        "Builds the initial plan from the saved answers. The operation is safe to retry: a repeated request returns the plan that already exists.",
      tags: ["Onboarding"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The onboarding is complete.",
          onboardingCompleteResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        409: errorResponses[409],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      try {
        const result = await deps.service.complete(auth.userId);
        return c.json(result);
      } catch (error) {
        if (error instanceof OnboardingError) {
          return errorResponse(error.code, error.message, error.status);
        }
        return errorResponse(
          "ONBOARDING_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },
];

/**
 * Build the onboarding routes.
 *
 * Routes stay thin: they extract the request, validate the input, call the
 * service layer and map the result onto a response.
 */
export function createOnboardingRoutes(options: OnboardingRoutesOptions) {
  const app = new Hono<OnboardingEnv>();

  app.onError((error) => {
    if (error instanceof OnboardingError) {
      return errorResponse(error.code, error.message, error.status);
    }
    return errorResponse(
      "ONBOARDING_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  });

  const dependencies: OnboardingRouteDependencies = {
    service: new OnboardingService({
      repository: options.repository,
      planService: new PlanService(),
      now: options.now,
      startTrial: options.startTrial,
      healthSnapshot: options.healthSnapshotService ?? null,
    }),
    authOptions: {
      repository: options.authRepository,
      sessionSecret: options.config.sessionSecret,
      sessionTtlMinutes: options.config.sessionTtlMinutes,
      cookieName: options.config.sessionCookieName,
      now: options.now,
    },
  };

  registerRoutes(app, ONBOARDING_ROUTES, dependencies);

  return app;
}
