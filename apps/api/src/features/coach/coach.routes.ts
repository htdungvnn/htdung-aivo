import { Hono } from "hono";
import { resolver } from "hono-openapi";
import {
  workoutSessionQuerySchema,
  workoutSessionUploadSchema,
} from "@aivo/validation";

import type { CoachRepository } from "../../db/types";
import { getAuthContext, requireAuth } from "../../middleware/auth.middleware";
import type { AuthVariables } from "../../middleware/auth.middleware";
import { errorResponse } from "../../middleware/error.middleware";
import { errorResponses, jsonResponse } from "../../openapi/components";
import { pathParameters, queryParameters } from "../../openapi/parameters";
import {
  pathParameter,
  registerRoutes,
  SESSION_SECURITY,
  type RouteSpecification,
} from "../../openapi/route-spec";

import type { AuthConfig } from "../auth/auth.config";
import type { AuthRepository } from "../../db/types";
import type { FeatureGuard } from "../billing/billing.guard";
import type { CoachAiProvider } from "./ai.provider";
import { BodyStateService } from "./body-state.service";
import { CoachError } from "./coach.errors";
import {
  coachBodyStateResponseSchema,
  coachRecommendationsResponseSchema,
  coachWorkoutSessionListSchema,
  coachWorkoutSessionSchema,
} from "./coach.schemas";
import { RecommendationService } from "./recommendation.service";
import { SessionService } from "./session.service";

/** The environment of the coach routes. */
type CoachEnv = { Variables: AuthVariables };

/**
 * The dependencies of the coach routes.
 *
 * The services are built per request, because they need the Worker bindings.
 */
export type CoachRouteDependencies = {
  repository: CoachRepository;
  authOptions: {
    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
  /**
   * The provider of the explanation.
   *
   * It is optional: without it the coach answers with the deterministic
   * recommendations and reports that the AI was unavailable.
   */
  aiProvider: CoachAiProvider | null;
  now: () => Date;
  generateId: () => string;
  /**
   * The guard of the paid features.
   *
   * The guard meters the explanation of the coach. It is optional so that the
   * routes stay usable without billing.
   */
  guard?: FeatureGuard | null;
};

/**
 * The routes of the coach feature.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const COACH_ROUTES: RouteSpecification<
  CoachEnv,
  CoachRouteDependencies
>[] = [
  /**
   * Upload a workout session.
   */
  {
    method: "post",
    path: "/workout-sessions",
    spec: {
      operationId: "uploadWorkoutSession",
      summary: "Upload a workout session",
      description:
        "Stores the metrics of a workout session that the device measured. The upload is idempotent on the session identifier: the same session uploaded twice returns the session that already exists instead of creating a second one.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(workoutSessionUploadSchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The session that already existed.",
          coachWorkoutSessionSchema,
        ),
        201: jsonResponse("The stored session.", coachWorkoutSessionSchema),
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

      const body = await c.req.json().catch(() => null);
      const parsed = workoutSessionUploadSchema.safeParse(body);

      if (!parsed.success) {
        return errorResponse(
          "INVALID_REQUEST",
          "The workout session is invalid.",
          400,
        );
      }

      const auth = getAuthContext(c);

      const service = new SessionService({
        repository: deps.repository,
        now: deps.now,
        generateId: deps.generateId,
      });

      const { session, created } = await service.upload(
        auth.userId,
        parsed.data,
      );

      return c.json(session, created ? 201 : 200);
    },
  },

  /**
   * The workout sessions of the user.
   */
  {
    method: "get",
    path: "/workout-sessions",
    spec: {
      operationId: "listWorkoutSessions",
      summary: "List the workout sessions",
      description: "Lists the workout sessions of the user, most recent first.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      parameters: queryParameters(workoutSessionQuerySchema),
      responses: {
        200: jsonResponse(
          "The workout sessions of the user.",
          coachWorkoutSessionListSchema,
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

      const parsed = workoutSessionQuerySchema.safeParse(c.req.query());

      if (!parsed.success) {
        return errorResponse("INVALID_REQUEST", "The query is invalid.", 400);
      }

      const auth = getAuthContext(c);

      const service = new SessionService({
        repository: deps.repository,
        now: deps.now,
        generateId: deps.generateId,
      });

      const sessions = await service.list(
        auth.userId,
        parsed.data.from ?? null,
        parsed.data.to ?? null,
      );

      return c.json({ sessions });
    },
  },

  /**
   * One workout session.
   */
  {
    method: "get",
    path: "/workout-sessions/:sessionId",
    spec: {
      operationId: "readWorkoutSession",
      summary: "Read a workout session",
      description:
        "Returns one workout session of the user. A session of another user is not found.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["sessionId"]),
      responses: {
        200: jsonResponse("The workout session.", coachWorkoutSessionSchema),
        401: errorResponses[401],
        404: errorResponses[404],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      const service = new SessionService({
        repository: deps.repository,
        now: deps.now,
        generateId: deps.generateId,
      });

      const session = await service.get(
        auth.userId,
        pathParameter(c, "sessionId"),
      );

      return c.json(session);
    },
  },

  /**
   * The body state of the user.
   */
  {
    method: "get",
    path: "/body-state",
    spec: {
      operationId: "readBodyState",
      summary: "Read the body state",
      description:
        "Returns the estimated state of the body after the latest workout session. The state is a fitness estimate, never a medical assessment.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The body state of the user.",
          coachBodyStateResponseSchema,
        ),
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      const service = new BodyStateService({
        repository: deps.repository,
        now: deps.now,
        generateId: deps.generateId,
      });

      const bodyState = await service.getLatest(auth.userId);

      return c.json({ bodyState });
    },
  },

  /**
   * The recommendations of the coach.
   */
  {
    method: "get",
    path: "/recommendations",
    spec: {
      operationId: "readCoachRecommendations",
      summary: "Read the recommendations",
      description:
        "Returns the recommendations of the coach for the latest workout session. The recommendations are filtered by deterministic rules before the explanation is written.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The recommendations of the coach.",
          coachRecommendationsResponseSchema,
        ),
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      const service = new RecommendationService({
        repository: deps.repository,
        aiProvider: deps.aiProvider,
        now: deps.now,
        generateId: deps.generateId,
        guard: deps.guard,
      });

      const { recommendations, aiUnavailable } = await service.getLatest(
        auth.userId,
      );

      return c.json({ recommendations, aiUnavailable });
    },
  },
];

/**
 * The options of the coach routes.
 */
export type CoachRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: CoachRepository;
  /** The provider of the explanation. It is optional. */
  aiProvider?: CoachAiProvider | null;
  now: () => Date;
  generateId?: () => string;
  /**
   * The guard of the paid features.
   *
   * The guard meters the explanation of the coach. It is optional so that the
   * routes stay usable without billing.
   */
  guard?: FeatureGuard | null;
};

/**
 * Build the coach routes.
 *
 * The routes are built per request, because they need the Worker bindings.
 */
export function createCoachRoutes(options: CoachRoutesOptions) {
  const app = new Hono<CoachEnv>();

  app.onError((error) => {
    if (error instanceof CoachError) {
      return errorResponse(error.code, error.message, error.status);
    }

    return errorResponse(
      "COACH_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  });

  const dependencies: CoachRouteDependencies = {
    repository: options.repository,
    authOptions: {
      repository: options.authRepository,
      sessionSecret: options.config.sessionSecret,
      sessionTtlMinutes: options.config.sessionTtlMinutes,
      cookieName: options.config.sessionCookieName,
      now: options.now,
    },
    aiProvider: options.aiProvider ?? null,
    now: options.now,
    generateId: options.generateId ?? (() => crypto.randomUUID()),
    guard: options.guard ?? null,
  };

  registerRoutes(app, COACH_ROUTES, dependencies);

  return app;
}
