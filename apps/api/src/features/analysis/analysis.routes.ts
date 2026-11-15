import { Hono } from "hono";
import { resolver } from "hono-openapi";

import { analysisQuerySchema } from "@aivo/validation";

import type {
  BodyRepository,
  CoachRepository,
  NutritionRepository,
  OnboardingRepository,
} from "../../db/types";
import { getAuthContext, requireAuth } from "../../middleware/auth.middleware";
import type { AuthVariables } from "../../middleware/auth.middleware";
import { errorResponse } from "../../middleware/error.middleware";
import { errorResponses, jsonResponse } from "../../openapi/components";
import { queryParameters } from "../../openapi/parameters";
import {
  registerRoutes,
  SESSION_SECURITY,
  type RouteSpecification,
} from "../../openapi/route-spec";

import type { AuthConfig } from "../auth/auth.config";
import type { FeatureGuard } from "../billing/billing.guard";
import type { AuthRepository } from "../../db/types";
import type { AnalysisConfig } from "./analysis.config";
import { resolveAnalysisConfig } from "./analysis.config";
import { AnalysisRequestError, AnalysisService } from "./analysis.service";
import {
  analysisOverviewResponseSchema,
  bodyAnalysisResponseSchema,
  insightListResponseSchema,
  movementAnalysisResponseSchema,
  nutritionAnalysisResponseSchema,
  recoveryAnalysisResponseSchema,
  workoutAnalysisResponseSchema,
} from "./analysis.schemas";

/** The environment of the analysis routes. */
type AnalysisEnv = { Variables: AuthVariables };

/**
 * The dependencies of the analysis routes.
 */
export type AnalysisRouteDependencies = {
  service: AnalysisService;
  authOptions: {
    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
};

/**
 * The routes of the analysis feature.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const ANALYSIS_ROUTES: RouteSpecification<
  AnalysisEnv,
  AnalysisRouteDependencies
>[] = [
  /**
   * The overview of the analysis.
   */
  {
    method: "get",
    path: "/overview",
    spec: {
      operationId: "readAnalysisOverview",
      summary: "Read the overview of the analysis",
      description:
        "Returns every domain of the analysis for the requested period: the body, the goal, the nutrition, the workout, the movement, the recovery and the most important insights.",
      tags: ["Analysis"],
      security: SESSION_SECURITY,
      parameters: queryParameters(analysisQuerySchema),
      responses: {
        200: jsonResponse(
          "The overview of the analysis.",
          analysisOverviewResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const request = readRequest(deps.service, c.req.query());

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      return c.json(await deps.service.getOverview(auth.userId, request.value));
    },
  },

  /**
   * The body analytics.
   */
  {
    method: "get",
    path: "/body",
    spec: {
      operationId: "readBodyAnalysis",
      summary: "Read the body analysis",
      description:
        "Returns the weight, the trend, the body mass index and the progress towards the goal for the requested period.",
      tags: ["Analysis"],
      security: SESSION_SECURITY,
      parameters: queryParameters(analysisQuerySchema),
      responses: {
        200: jsonResponse(
          "The body analysis.",
          bodyAnalysisResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const request = readRequest(deps.service, c.req.query());

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      return c.json(await deps.service.getBody(auth.userId, request.value));
    },
  },

  /**
   * The nutrition analytics.
   */
  {
    method: "get",
    path: "/nutrition",
    spec: {
      operationId: "readNutritionAnalysis",
      summary: "Read the nutrition analysis",
      description:
        "Returns the average calories, the adherence to the calorie and the protein targets and the daily series for the requested period.",
      tags: ["Analysis"],
      security: SESSION_SECURITY,
      parameters: queryParameters(analysisQuerySchema),
      responses: {
        200: jsonResponse(
          "The nutrition analysis.",
          nutritionAnalysisResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const request = readRequest(deps.service, c.req.query());

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      return c.json(
        await deps.service.getNutrition(auth.userId, request.value),
      );
    },
  },

  /**
   * The workout analytics.
   */
  {
    method: "get",
    path: "/workouts",
    spec: {
      operationId: "readWorkoutAnalysis",
      summary: "Read the workout analysis",
      description:
        "Returns the number of sessions, the completion of the plan, the training load and the load of every muscle group for the requested period.",
      tags: ["Analysis"],
      security: SESSION_SECURITY,
      parameters: queryParameters(analysisQuerySchema),
      responses: {
        200: jsonResponse(
          "The workout analysis.",
          workoutAnalysisResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const request = readRequest(deps.service, c.req.query());

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      return c.json(await deps.service.getWorkout(auth.userId, request.value));
    },
  },

  /**
   * The movement analytics.
   */
  {
    method: "get",
    path: "/movement",
    spec: {
      operationId: "readMovementAnalysis",
      summary: "Read the movement analysis",
      description:
        "Returns the quality of the movement, the share of the valid repetitions and the form issues for the requested period.",
      tags: ["Analysis"],
      security: SESSION_SECURITY,
      parameters: queryParameters(analysisQuerySchema),
      responses: {
        200: jsonResponse(
          "The movement analysis.",
          movementAnalysisResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const request = readRequest(deps.service, c.req.query());

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      return c.json(
        await deps.service.getMovement(auth.userId, request.value),
      );
    },
  },

  /**
   * The recovery analytics.
   */
  {
    method: "get",
    path: "/recovery",
    spec: {
      operationId: "readRecoveryAnalysis",
      summary: "Read the recovery analysis",
      description:
        "Returns the recovery state, the recovery of every muscle group and the daily timeline for the requested period.",
      tags: ["Analysis"],
      security: SESSION_SECURITY,
      parameters: queryParameters(analysisQuerySchema),
      responses: {
        200: jsonResponse(
          "The recovery analysis.",
          recoveryAnalysisResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const request = readRequest(deps.service, c.req.query());

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      return c.json(
        await deps.service.getRecovery(auth.userId, request.value),
      );
    },
  },

  /**
   * The insights of the period.
   */
  {
    method: "get",
    path: "/insights",
    spec: {
      operationId: "listAnalysisInsights",
      summary: "List the insights of the analysis",
      description:
        "Returns the insights of the requested period, ordered by their priority. Every insight carries the numbers it is based on.",
      tags: ["Analysis"],
      security: SESSION_SECURITY,
      parameters: queryParameters(analysisQuerySchema),
      responses: {
        200: jsonResponse(
          "The insights of the period.",
          insightListResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const request = readRequest(deps.service, c.req.query());

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      return c.json(await deps.service.getInsights(auth.userId, request.value));
    },
  },
];

/**
 * Read the request of an analysis endpoint.
 *
 * The routes stay thin: the request is validated by the service, and an
 * invalid request is answered before any data is read.
 */
function readRequest(
  service: AnalysisService,
  query: Record<string, string | undefined>,
):
  | { value: ReturnType<AnalysisService["parseRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parseRequest(query) };
  } catch (error) {
    if (error instanceof AnalysisRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }
    return {
      error: errorResponse(
        "ANALYSIS_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      ),
    };
  }
}

/**
 * The options of the analysis routes.
 */
export type AnalysisRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  bodyRepository: BodyRepository;
  onboardingRepository: OnboardingRepository;
  nutritionRepository: NutritionRepository;
  coachRepository: CoachRepository;
  now: () => Date;
  analysisConfig?: AnalysisConfig;
  /**
   * The guard of the paid features.
   *
   * The guard bounds the history a plan may read. It is optional so that the
   * routes stay usable without billing.
   */
  guard?: FeatureGuard | null;
};

/**
 * Build the analysis routes.
 *
 * The routes are built per request, because they need the Worker bindings.
 */
export function createAnalysisRoutes(options: AnalysisRoutesOptions) {
  const app = new Hono<AnalysisEnv>();

  const dependencies: AnalysisRouteDependencies = {
    service: new AnalysisService({
      bodyRepository: options.bodyRepository,
      onboardingRepository: options.onboardingRepository,
      nutritionRepository: options.nutritionRepository,
      coachRepository: options.coachRepository,
      config:
        options.analysisConfig ??
        resolveAnalysisConfig({}),
      now: options.now,
      guard: options.guard ?? null,
    }),
    authOptions: {
      repository: options.authRepository,
      sessionSecret: options.config.sessionSecret,
      sessionTtlMinutes: options.config.sessionTtlMinutes,
      cookieName: options.config.sessionCookieName,
      now: options.now,
    },
  };

  registerRoutes(app, ANALYSIS_ROUTES, dependencies);

  return app;
}

export { resolver };
