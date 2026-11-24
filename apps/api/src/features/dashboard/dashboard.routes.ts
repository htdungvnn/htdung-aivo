import { Hono } from "hono";
import { resolver } from "hono-openapi";

import { dashboardQuerySchema } from "@aivo/validation";

import type {
  AuthRepository,
  BodyRepository,
  CoachRepository,
  MissionRepository,
  NutritionRepository,
  OnboardingRepository,
  ScheduleRepository,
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
import type { DashboardConfig } from "./dashboard.config";
import { resolveDashboardConfig } from "./dashboard.config";
import { dashboardResponseSchema } from "./dashboard.schemas";
import { DashboardRequestError, DashboardService } from "./dashboard.service";

/** The environment of the dashboard routes. */
type DashboardEnv = { Variables: AuthVariables };

/**
 * The dependencies of the dashboard routes.
 */
export type DashboardRouteDependencies = {
  service: DashboardService;
  authOptions: {
    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
};

/**
 * The routes of the dashboard feature.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const DASHBOARD_ROUTES: RouteSpecification<
  DashboardEnv,
  DashboardRouteDependencies
>[] = [
  /**
   * The whole dashboard.
   */
  {
    method: "get",
    path: "/",
    spec: {
      operationId: "readDashboard",
      summary: "Read the dashboard",
      description:
        "Returns everything the dashboard shows in one request: the cards of the day, the body progress, the goal, the activity, the workout, the nutrition, the daily brief, the insights, the recommended actions and the AIVO daily score. Every widget carries its own state, so a widget without data never breaks the screen.",
      tags: ["Dashboard"],
      security: SESSION_SECURITY,
      parameters: queryParameters(dashboardQuerySchema),
      responses: {
        200: jsonResponse("The dashboard.", dashboardResponseSchema),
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

      return c.json(await deps.service.getDashboard(auth.userId, request.value));
    },
  },
];

/**
 * Read the request of the dashboard endpoint.
 *
 * The routes stay thin: the request is validated by the service, and an
 * invalid request is answered before any data is read.
 */
function readRequest(
  service: DashboardService,
  query: Record<string, string | undefined>,
):
  | { value: ReturnType<DashboardService["parseRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parseRequest(query) };
  } catch (error) {
    if (error instanceof DashboardRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }

    return {
      error: errorResponse(
        "DASHBOARD_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      ),
    };
  }
}

/**
 * The options of the dashboard routes.
 */
export type DashboardRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  bodyRepository: BodyRepository;
  onboardingRepository: OnboardingRepository;
  nutritionRepository: NutritionRepository;
  coachRepository: CoachRepository;
  missionRepository: MissionRepository;
  scheduleRepository: ScheduleRepository;
  now: () => Date;
  dashboardConfig?: DashboardConfig;
};

/**
 * Build the dashboard routes.
 *
 * The routes are built per request, because they need the Worker bindings.
 */
export function createDashboardRoutes(options: DashboardRoutesOptions) {
  const app = new Hono<DashboardEnv>();

  const dependencies: DashboardRouteDependencies = {
    service: new DashboardService({
      bodyRepository: options.bodyRepository,
      onboardingRepository: options.onboardingRepository,
      nutritionRepository: options.nutritionRepository,
      coachRepository: options.coachRepository,
      missionRepository: options.missionRepository,
      scheduleRepository: options.scheduleRepository,
      config: options.dashboardConfig ?? resolveDashboardConfig({}),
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

  registerRoutes(app, DASHBOARD_ROUTES, dependencies);

  return app;
}

export { resolver };
