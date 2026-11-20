import { Hono } from "hono";
import { resolver } from "hono-openapi";

import { weeklyReportQuerySchema } from "@aivo/validation";

import type {
  AuthRepository,
  BodyRepository,
  CoachRepository,
  HealthRepository,
  MissionRepository,
  NutritionRepository,
  OnboardingRepository,
  WeeklyReportRepository,
} from "../../db/types";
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
import type { FeatureGuard } from "../billing/billing.guard";
import type { ProgramService } from "../program/program.service";
import type { WeeklyReportConfig } from "./weekly-report.config";
import { resolveWeeklyReportConfig } from "./weekly-report.config";
import { WeeklyReportError } from "./weekly-report.errors";
import {
  weeklyReportDetailResponseSchema,
  weeklyReportListResponseSchema,
  weeklyReportLatestResponseSchema,
  weeklyReportPreferencesResponseSchema,
  weeklyReportPreferencesSchema,
} from "./weekly-report.schemas";
import {
  WeeklyReportRequestError,
  WeeklyReportService,
} from "./weekly-report.service";

/** The environment of the weekly report routes. */
type WeeklyReportEnv = { Variables: AuthVariables };

/**
 * The dependencies of the weekly report routes.
 */
export type WeeklyReportRouteDependencies = {
  service: WeeklyReportService;
  authOptions: {
    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
};

/**
 * The routes of the weekly report.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const WEEKLY_REPORT_ROUTES: RouteSpecification<
  WeeklyReportEnv,
  WeeklyReportRouteDependencies
>[] = [
  /**
   * The history of the reports.
   */
  {
    method: "get",
    path: "/",
    spec: {
      operationId: "listWeeklyReports",
      summary: "Read the history of the weekly reports",
      description:
        "Returns the weekly reports of the user, the most recent period first. The report of the last completed week is generated when it does not exist yet, and the generation is idempotent: one report exists per user and per period, so opening the screen twice never creates two reports.",
      tags: ["Weekly Report"],
      security: SESSION_SECURITY,
      parameters: queryParameters(weeklyReportQuerySchema),
      responses: {
        200: jsonResponse(
          "The history of the weekly reports.",
          weeklyReportListResponseSchema,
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

      return c.json(await deps.service.listReports(auth.userId, request.value));
    },
  },

  /**
   * The most recent report.
   */
  {
    method: "get",
    path: "/latest",
    spec: {
      operationId: "readLatestWeeklyReport",
      summary: "Read the most recent weekly report",
      description:
        "Returns the most recent weekly report of the user. The report of the last completed week is generated when it does not exist yet, and the generation is idempotent: one report exists per user and per period.",
      tags: ["Weekly Report"],
      security: SESSION_SECURITY,
      parameters: queryParameters(weeklyReportQuerySchema),
      responses: {
        200: jsonResponse(
          "The most recent weekly report.",
          weeklyReportLatestResponseSchema,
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

      return c.json(await deps.service.getLatest(auth.userId, request.value));
    },
  },

  /**
   * The preferences of the weekly report.
   */
  {
    method: "get",
    path: "/preferences",
    spec: {
      operationId: "readWeeklyReportPreferences",
      summary: "Read the preferences of the weekly report",
      description:
        "Returns the preferences of the weekly report of the user: the delivery day and time, the timezone, the detail level of the email and whether the email is enabled. A user who never changed the preferences gets the defaults.",
      tags: ["Weekly Report"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The preferences of the weekly report.",
          weeklyReportPreferencesResponseSchema,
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

      return c.json(await deps.service.getPreferences(auth.userId));
    },
  },

  /**
   * Store the preferences of the weekly report.
   */
  {
    method: "put",
    path: "/preferences",
    spec: {
      operationId: "saveWeeklyReportPreferences",
      summary: "Store the preferences of the weekly report",
      description:
        "Stores the preferences of the weekly report of the user. The preferences are independent from the account and the security emails: a user can unsubscribe from the weekly report without losing an important email.",
      tags: ["Weekly Report"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(weeklyReportPreferencesSchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The stored preferences of the weekly report.",
          weeklyReportPreferencesResponseSchema,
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

      const request = readPreferencesRequest(deps.service, await c.req.json());

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      try {
        return c.json(
          await deps.service.savePreferences(auth.userId, request.value),
        );
      } catch (error) {
        if (error instanceof WeeklyReportError) {
          return errorResponse(error.code, error.message, error.status);
        }

        return errorResponse(
          "REPORT_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },

  /**
   * One report of the user.
   */
  {
    method: "get",
    path: "/:id",
    spec: {
      operationId: "readWeeklyReport",
      summary: "Read one weekly report",
      description:
        "Returns one weekly report of the user. A report of another user is not found: the authorization never relies on the client.",
      tags: ["Weekly Report"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id"]),
      responses: {
        200: jsonResponse(
          "The weekly report.",
          weeklyReportDetailResponseSchema,
        ),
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

      try {
        return c.json(
          await deps.service.getReport(auth.userId, pathParameter(c, "id")),
        );
      } catch (error) {
        if (error instanceof WeeklyReportError) {
          return errorResponse(error.code, error.message, error.status);
        }

        return errorResponse(
          "REPORT_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },
];

/**
 * Read the request of the endpoints of the weekly report.
 *
 * The routes stay thin: the request is validated by the service, and an
 * invalid request is answered before any data is read.
 */
function readRequest(
  service: WeeklyReportService,
  query: Record<string, string | undefined>,
):
  | { value: ReturnType<WeeklyReportService["parseRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parseRequest(query) };
  } catch (error) {
    if (error instanceof WeeklyReportRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }

    return {
      error: errorResponse(
        "REPORT_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      ),
    };
  }
}

/**
 * Read the body of the endpoint of the preferences.
 */
function readPreferencesRequest(
  service: WeeklyReportService,
  body: unknown,
):
  | { value: ReturnType<WeeklyReportService["parsePreferencesRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parsePreferencesRequest(body) };
  } catch (error) {
    if (error instanceof WeeklyReportRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }

    return {
      error: errorResponse(
        "REPORT_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      ),
    };
  }
}

/**
 * The options of the weekly report routes.
 */
export type WeeklyReportRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: WeeklyReportRepository;
  missionRepository: MissionRepository;
  onboardingRepository: OnboardingRepository;
  nutritionRepository: NutritionRepository;
  coachRepository: CoachRepository;
  bodyRepository: BodyRepository;
  /**
   * The repository of the materialized health state.
   *
   * The report reads the snapshots of the period for the recovery and the
   * target that was in force.
   */
  healthRepository?: HealthRepository | null;
  /**
   * The program of the user.
   *
   * The progression of the report compares the program with what the user
   * did, so the report needs the program of the user.
   */
  program?: ProgramService | null;
  /**
   * The guard of the paid features.
   *
   * The guard resolves the depth of the report from the entitlements of the
   * user. It is optional so that the routes stay usable without billing.
   */
  guard?: FeatureGuard | null;
  now: () => Date;
  weeklyReportConfig?: WeeklyReportConfig;
};

/**
 * Build the weekly report routes.
 *
 * The routes are built per request, because they need the Worker bindings.
 */
export function createWeeklyReportRoutes(options: WeeklyReportRoutesOptions) {
  const app = new Hono<WeeklyReportEnv>();

  const dependencies: WeeklyReportRouteDependencies = {
    service: new WeeklyReportService({
      repository: options.repository,
      missionRepository: options.missionRepository,
      onboardingRepository: options.onboardingRepository,
      nutritionRepository: options.nutritionRepository,
      coachRepository: options.coachRepository,
      bodyRepository: options.bodyRepository,
      healthRepository: options.healthRepository ?? null,
      program: options.program ?? null,
      config: options.weeklyReportConfig ?? resolveWeeklyReportConfig({}),
      guard: options.guard ?? null,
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

  registerRoutes(app, WEEKLY_REPORT_ROUTES, dependencies);

  return app;
}

export { resolver };
