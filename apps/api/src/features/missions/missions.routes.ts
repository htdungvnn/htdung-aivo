import { Hono } from "hono";
import { resolver } from "hono-openapi";

import {
  missionsCalendarQuerySchema,
  missionsQuerySchema,
} from "@aivo/validation";

import type {
  AuthRepository,
  BodyRepository,
  CoachRepository,
  MissionRepository,
  NutritionRepository,
  OnboardingRepository,
} from "../../db/types";
import { getAuthContext, requireAuth } from "../../middleware/auth.middleware";
import type { AuthVariables } from "../../middleware/auth.middleware";
import { errorResponse } from "../../middleware/error.middleware";
import { errorResponses, jsonResponse } from "../../openapi/components";
import { queryParameters } from "../../openapi/parameters";
import {
  pathParameter,
  registerRoutes,
  SESSION_SECURITY,
  type RouteSpecification,
} from "../../openapi/route-spec";

import type { AuthConfig } from "../auth/auth.config";
import type { MissionsConfig } from "./missions.config";
import { resolveMissionsConfig } from "./missions.config";
import { MissionsError } from "./missions.errors";
import {
  completeMissionResponseSchema,
  dailyMissionsResponseSchema,
  streakCalendarResponseSchema,
  streakDetailResponseSchema,
} from "./missions.schemas";
import { MissionsRequestError, MissionsService } from "./missions.service";

/** The environment of the missions routes. */
type MissionsEnv = { Variables: AuthVariables };

/**
 * The dependencies of the missions routes.
 */
export type MissionsRouteDependencies = {
  service: MissionsService;
  authOptions: {
    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
};

/**
 * The routes of the daily missions and the streak.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const MISSIONS_ROUTES: RouteSpecification<
  MissionsEnv,
  MissionsRouteDependencies
>[] = [
  /**
   * The missions of the day.
   */
  {
    method: "get",
    path: "/today",
    spec: {
      operationId: "readDailyMissions",
      summary: "Read the missions of the day",
      description:
        "Returns the missions of the day, the progress towards the daily goal and the streak of the user. The service settles the days that ended before it answers, so the streak is up to date even when the user did not open the app for a few days.",
      tags: ["Missions"],
      security: SESSION_SECURITY,
      parameters: queryParameters(missionsQuerySchema),
      responses: {
        200: jsonResponse("The missions of the day.", dailyMissionsResponseSchema),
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
        await deps.service.getToday(auth.userId, request.value),
      );
    },
  },

  /**
   * The calendar of the streak.
   */
  {
    method: "get",
    path: "/calendar",
    spec: {
      operationId: "readStreakCalendar",
      summary: "Read the calendar of the streak",
      description:
        "Returns the days of the calendar of the streak, with the state of every day: completed, protected by a streak freeze, missed, pending or in the future.",
      tags: ["Missions"],
      security: SESSION_SECURITY,
      parameters: queryParameters(missionsCalendarQuerySchema),
      responses: {
        200: jsonResponse(
          "The calendar of the streak.",
          streakCalendarResponseSchema,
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

      const request = readCalendarRequest(deps.service, c.req.query());

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      return c.json(
        await deps.service.getCalendar(auth.userId, request.value),
      );
    },
  },

  /**
   * The streak of the user.
   */
  {
    method: "get",
    path: "/streak",
    spec: {
      operationId: "readStreak",
      summary: "Read the streak of the user",
      description:
        "Returns the current streak, the longest streak, the number of streak freezes, the milestones that were reached and the level of the user.",
      tags: ["Missions"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse("The streak of the user.", streakDetailResponseSchema),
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

      return c.json(await deps.service.getStreak(auth.userId));
    },
  },

  /**
   * Complete a mission by hand.
   */
  {
    method: "post",
    path: "/:id/complete",
    spec: {
      operationId: "completeDailyMission",
      summary: "Complete a mission by hand",
      description:
        "Completes a mission the user can complete by hand. A mission a platform verifies is never completed by a click, so a user cannot claim a step count they never walked.",
      tags: ["Missions"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The completed mission.",
          completeMissionResponseSchema,
        ),
        401: errorResponses[401],
        404: errorResponses[404],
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
        return c.json(
          await deps.service.completeMission(
            auth.userId,
            pathParameter(c, "id"),
            deps.service.parseRequest({}).timeZone,
          ),
        );
      } catch (error) {
        if (error instanceof MissionsError) {
          return errorResponse(error.code, error.message, error.status);
        }

        return errorResponse(
          "MISSIONS_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },
];

/**
 * Read the request of the endpoint of the missions of the day.
 *
 * The routes stay thin: the request is validated by the service, and an
 * invalid request is answered before any data is read.
 */
function readRequest(
  service: MissionsService,
  query: Record<string, string | undefined>,
):
  | { value: ReturnType<MissionsService["parseRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parseRequest(query) };
  } catch (error) {
    if (error instanceof MissionsRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }

    return {
      error: errorResponse(
        "MISSIONS_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      ),
    };
  }
}

/**
 * Read the request of the endpoint of the calendar.
 */
function readCalendarRequest(
  service: MissionsService,
  query: Record<string, string | undefined>,
):
  | { value: ReturnType<MissionsService["parseCalendarRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parseCalendarRequest(query) };
  } catch (error) {
    if (error instanceof MissionsRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }

    return {
      error: errorResponse(
        "MISSIONS_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      ),
    };
  }
}

/**
 * The options of the missions routes.
 */
export type MissionsRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: MissionRepository;
  onboardingRepository: OnboardingRepository;
  nutritionRepository: NutritionRepository;
  coachRepository: CoachRepository;
  bodyRepository: BodyRepository;
  now: () => Date;
  missionsConfig?: MissionsConfig;
};

/**
 * Build the missions routes.
 *
 * The routes are built per request, because they need the Worker bindings.
 */
export function createMissionsRoutes(options: MissionsRoutesOptions) {
  const app = new Hono<MissionsEnv>();

  const dependencies: MissionsRouteDependencies = {
    service: new MissionsService({
      repository: options.repository,
      onboardingRepository: options.onboardingRepository,
      nutritionRepository: options.nutritionRepository,
      coachRepository: options.coachRepository,
      bodyRepository: options.bodyRepository,
      config: options.missionsConfig ?? resolveMissionsConfig({}),
      now: options.now,
    }),
    authOptions: {
      repository: options.authRepository,
      sessionSecret: options.config.sessionSecret,
      sessionTtlMinutes: options.config.sessionTtlMinutes,
      cookieName: options.config.sessionCookieName,
      now: options.now,
    },
  };

  registerRoutes(app, MISSIONS_ROUTES, dependencies);

  return app;
}

export { resolver };
