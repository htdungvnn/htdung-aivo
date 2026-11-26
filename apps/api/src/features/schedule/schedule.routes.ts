import { Hono } from "hono";
import { resolver } from "hono-openapi";
import {
  createScheduleItemSchema,
  moveScheduleItemSchema,
  scheduleQuerySchema,
  skipScheduleItemSchema,
  updateScheduleItemSchema,
} from "@aivo/validation";

import type {
  AuthRepository,
  BodyRepository,
  CoachRepository,
  MissionRepository,
  OnboardingRepository,
  ScheduleRepository,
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
import { SubscriptionError } from "../billing/billing.errors";
import type { ScheduleConfig } from "./schedule.config";
import { resolveScheduleConfig } from "./schedule.config";
import { ScheduleError } from "./schedule.errors";
import {
  createScheduleItemBodySchema,
  moveScheduleItemBodySchema,
  resolveScheduleConflictsBodySchema,
  resolveScheduleConflictsResponseSchema,
  scheduleDayResponseSchema,
  scheduleItemResponseSchema,
  schedulePreferencesBodySchema,
  schedulePreferencesResponseSchema,
  scheduleWeekResponseSchema,
  skipScheduleItemBodySchema,
  swapScheduleExerciseBodySchema,
  updateScheduleItemBodySchema,
  updatedScheduleItemResponseSchema,
} from "./schedule.schemas";
import { ScheduleRequestError, ScheduleService } from "./schedule.service";
import type { ScheduleServiceDependencies } from "./schedule.service";

/** The environment of the schedule routes. */
type ScheduleEnv = { Variables: AuthVariables };

/**
 * The dependencies of the schedule routes.
 */
export type ScheduleRouteDependencies = {
  service: ScheduleService;
  authOptions: {
    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
};

/**
 * The routes of the schedule.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const SCHEDULE_ROUTES: RouteSpecification<
  ScheduleEnv,
  ScheduleRouteDependencies
>[] = [
  /**
   * The schedule of the day.
   */
  {
    method: "get",
    path: "/today",
    spec: {
      operationId: "readScheduleToday",
      summary: "Read the schedule of the day",
      description:
        "Returns the activities of the day of the user, the summary of the day and the conflicts the day carries. The service plans the day when it has no plan yet, so the answer is always a complete day.",
      tags: ["Schedule"],
      security: SESSION_SECURITY,
      parameters: queryParameters(scheduleQuerySchema),
      responses: {
        200: jsonResponse("The schedule of the day.", scheduleDayResponseSchema),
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

      const defer = backgroundRunner(c);

      return c.json(
        await deps.service.getToday(
          auth.userId,
          request.value,
          defer ? { defer } : {},
        ),
      );
    },
  },

  /**
   * The schedule of the week.
   */
  {
    method: "get",
    path: "/week",
    spec: {
      operationId: "readScheduleWeek",
      summary: "Read the schedule of the week",
      description:
        "Returns the seven days of the week of the user, with the activities of every day and the conflicts of the week. The week starts on a Monday, unless the client asks for another first day.",
      tags: ["Schedule"],
      security: SESSION_SECURITY,
      parameters: queryParameters(scheduleQuerySchema),
      responses: {
        200: jsonResponse("The schedule of the week.", scheduleWeekResponseSchema),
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

      return c.json(await deps.service.getWeek(auth.userId, request.value));
    },
  },

  /**
   * The preferences of the schedule.
   */
  {
    method: "get",
    path: "/preferences",
    spec: {
      operationId: "readSchedulePreferences",
      summary: "Read the preferences of the schedule",
      description:
        "Returns the availability and the preferences the schedule is built on: the preferred moment of the training, the length of a session, the number of sessions of the week, the meal times and the sleep schedule.",
      tags: ["Schedule"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The preferences of the schedule.",
          schedulePreferencesResponseSchema,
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
   * Store the preferences of the schedule.
   */
  {
    method: "put",
    path: "/preferences",
    spec: {
      operationId: "updateSchedulePreferences",
      summary: "Store the preferences of the schedule",
      description:
        "Stores the availability and the preferences the schedule is built on. Only the fields the client sends are changed, so a screen never overwrites a preference it never read.",
      tags: ["Schedule"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(schedulePreferencesBodySchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The stored preferences of the schedule.",
          schedulePreferencesResponseSchema,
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

      const request = readPreferencesRequest(deps.service, await readBody(c));

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      return c.json(
        await deps.service.savePreferences(auth.userId, request.value),
      );
    },
  },

  /**
   * Add an activity to the schedule.
   */
  {
    method: "post",
    path: "/items",
    spec: {
      operationId: "createScheduleItem",
      summary: "Add an activity to the schedule",
      description:
        "Adds an activity to the schedule of the user. The answer carries the conflicts the activity creates and the suggestion of the engine, so the user decides instead of being corrected.",
      tags: ["Schedule"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(createScheduleItemBodySchema),
          },
        },
      },
      responses: {
        201: jsonResponse("The added activity.", scheduleItemResponseSchema),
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

      const request = readCreateRequest(deps.service, await readBody(c));

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      const created = await deps.service.createItem(auth.userId, request.value);

      return c.json(created, 201);
    },
  },

  /**
   * Update an activity of the schedule.
   */
  {
    method: "put",
    path: "/items/:id",
    spec: {
      operationId: "updateScheduleItem",
      summary: "Update an activity of the schedule",
      description:
        "Updates an activity of the schedule of the user. Only the fields the client sends are changed.",
      tags: ["Schedule"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id"]),
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(updateScheduleItemBodySchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The updated activity.",
          updatedScheduleItemResponseSchema,
        ),
        400: errorResponses[400],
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

      const request = readUpdateRequest(deps.service, await readBody(c));

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      const updated = await deps.service.updateItem(
        auth.userId,
        pathParameter(c, "id"),
        request.value,
      );

      return c.json(updated);
    },
  },

  /**
   * Move an activity to another day or to another moment.
   */
  {
    method: "post",
    path: "/items/:id/move",
    spec: {
      operationId: "moveScheduleItem",
      summary: "Move an activity of the schedule",
      description:
        "Moves an activity of the schedule of the user to another day or to another moment. A locked activity is never moved.",
      tags: ["Schedule"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id"]),
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(moveScheduleItemBodySchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The moved activity.",
          updatedScheduleItemResponseSchema,
        ),
        400: errorResponses[400],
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

      const request = readMoveRequest(deps.service, await readBody(c));

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      const moved = await deps.service.moveItem(
        auth.userId,
        pathParameter(c, "id"),
        request.value,
      );

      return c.json(moved);
    },
  },

  /**
   * Skip an activity of the schedule.
   */
  {
    method: "post",
    path: "/items/:id/skip",
    spec: {
      operationId: "skipScheduleItem",
      summary: "Skip an activity of the schedule",
      description:
        "Marks an activity of the schedule of the user as skipped. A skipped activity is never rescheduled automatically: the answer carries the suggestion of the engine and the user decides.",
      tags: ["Schedule"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id"]),
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: resolver(skipScheduleItemBodySchema),
          },
        },
      },
      responses: {
        200: jsonResponse("The skipped activity.", scheduleItemResponseSchema),
        400: errorResponses[400],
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

      const request = readSkipRequest(deps.service, await readBody(c));

      if ("error" in request) {
        return request.error;
      }

      const auth = getAuthContext(c);

      const skipped = await deps.service.skipItem(
        auth.userId,
        pathParameter(c, "id"),
        request.value,
      );

      return c.json(skipped);
    },
  },

  /**
   * Swap the dish of a meal.
   */
  {
    method: "post",
    path: "/items/:id/swap-meal",
    spec: {
      operationId: "swapScheduleMeal",
      summary: "Swap the dish of a meal",
      description:
        "Replaces the suggested dish of a meal slot with the next dish closest to the target of the slot: the curated library first, then the dishes already stored for every user. A model writes a new dish only when both ran out; the dish is checked, stored for every user and shown as an estimate.",
      tags: ["Schedule"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id"]),
      responses: {
        200: jsonResponse("The meal with its new dish.", scheduleItemResponseSchema),
        400: errorResponses[400],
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
          await deps.service.swapMeal(auth.userId, pathParameter(c, "id")),
        );
      } catch (error) {
        if (error instanceof ScheduleRequestError) {
          return errorResponse("INVALID_REQUEST", error.message, 400);
        }
        throw error;
      }
    },
  },

  /**
   * Swap one exercise of a workout.
   */
  {
    method: "post",
    path: "/items/:id/swap-exercise",
    spec: {
      operationId: "swapScheduleExercise",
      summary: "Swap an exercise of a workout",
      description:
        "Replaces one exercise of a planned workout with another exercise of the catalog: never harder, not already in the session, the same muscles when the catalog has one. The calories of the session are recalculated. No model is called.",
      tags: ["Schedule"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id"]),
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(swapScheduleExerciseBodySchema),
          },
        },
      },
      responses: {
        200: jsonResponse("The workout with the new exercise.", scheduleItemResponseSchema),
        400: errorResponses[400],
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

      const body = await readBody(c);
      let input;
      try {
        input = deps.service.parseSwapRequest(body);
      } catch (error) {
        if (error instanceof ScheduleRequestError) {
          return errorResponse("INVALID_REQUEST", error.message, 400);
        }
        throw error;
      }

      const auth = getAuthContext(c);

      try {
        return c.json(
          await deps.service.swapExercise(
            auth.userId,
            pathParameter(c, "id"),
            input,
          ),
        );
      } catch (error) {
        if (error instanceof ScheduleRequestError) {
          return errorResponse("INVALID_REQUEST", error.message, 400);
        }
        throw error;
      }
    },
  },

  /**
   * Resolve the conflicts of a day of the schedule.
   */
  {
    method: "post",
    path: "/conflicts/resolve",
    spec: {
      operationId: "resolveScheduleConflicts",
      summary: "Resolve the conflicts of a day",
      description:
        "Moves the activities of a day that overlap into the first free window of the availability of the user. The engine decides what moves: a locked activity never moves and an activity that is over is never rewritten. The answer carries the day as it stands and the conflicts that could not be cleared. No model is called.",
      tags: ["Schedule"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(resolveScheduleConflictsBodySchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The day after the resolution.",
          resolveScheduleConflictsResponseSchema,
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

      const body = await readBody(c);
      let input;
      try {
        input = deps.service.parseResolveRequest(body);
      } catch (error) {
        if (error instanceof ScheduleRequestError) {
          return errorResponse("INVALID_REQUEST", error.message, 400);
        }
        throw error;
      }

      const auth = getAuthContext(c);

      return c.json(await deps.service.resolveConflicts(auth.userId, input));
    },
  },
];

/**
 * Read the body of a request.
 *
 * A body that cannot be read is an invalid request, never an internal
 * error: the client sent something the API cannot read.
 */
async function readBody(c: {
  req: { json(): Promise<unknown> };
}): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

/**
 * The runner of the tasks that finish after the response.
 *
 * Hono throws when the request has no execution context, which is the case
 * of a test that calls the app directly. The runner is then absent and the
 * service does the work before it answers.
 */
function backgroundRunner(c: {
  executionCtx: { waitUntil(task: Promise<unknown>): void };
}): ((task: Promise<unknown>) => void) | undefined {
  try {
    const context = c.executionCtx;

    return (task) => context.waitUntil(task);
  } catch {
    return undefined;
  }
}

/**
 * Read the request of the endpoints of the schedule.
 */
function readRequest(
  service: ScheduleService,
  query: Record<string, string | undefined>,
):
  | { value: ReturnType<ScheduleService["parseRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parseRequest(query) };
  } catch (error) {
    if (error instanceof ScheduleRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }

    return {
      error: errorResponse(
        "SCHEDULE_INTERNAL_ERROR",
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
  service: ScheduleService,
  body: unknown,
):
  | { value: ReturnType<ScheduleService["parsePreferencesRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parsePreferencesRequest(body) };
  } catch (error) {
    if (error instanceof ScheduleRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }

    return {
      error: errorResponse(
        "SCHEDULE_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      ),
    };
  }
}

/**
 * Read the body of the endpoint that creates an activity.
 */
function readCreateRequest(
  service: ScheduleService,
  body: unknown,
):
  | { value: ReturnType<ScheduleService["parseCreateRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parseCreateRequest(body) };
  } catch (error) {
    if (error instanceof ScheduleRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }

    return {
      error: errorResponse(
        "SCHEDULE_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      ),
    };
  }
}

/**
 * Read the body of the endpoint that updates an activity.
 */
function readUpdateRequest(
  service: ScheduleService,
  body: unknown,
):
  | { value: ReturnType<ScheduleService["parseUpdateRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parseUpdateRequest(body) };
  } catch (error) {
    if (error instanceof ScheduleRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }

    return {
      error: errorResponse(
        "SCHEDULE_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      ),
    };
  }
}

/**
 * Read the body of the endpoint that moves an activity.
 */
function readMoveRequest(
  service: ScheduleService,
  body: unknown,
):
  | { value: ReturnType<ScheduleService["parseMoveRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parseMoveRequest(body) };
  } catch (error) {
    if (error instanceof ScheduleRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }

    return {
      error: errorResponse(
        "SCHEDULE_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      ),
    };
  }
}

/**
 * Read the body of the endpoint that skips an activity.
 */
function readSkipRequest(
  service: ScheduleService,
  body: unknown,
):
  | { value: ReturnType<ScheduleService["parseSkipRequest"]> }
  | { error: Response } {
  try {
    return { value: service.parseSkipRequest(body) };
  } catch (error) {
    if (error instanceof ScheduleRequestError) {
      return {
        error: errorResponse("INVALID_REQUEST", error.message, 400),
      };
    }

    return {
      error: errorResponse(
        "SCHEDULE_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      ),
    };
  }
}

/**
 * The options of the schedule routes.
 */
export type ScheduleRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: ScheduleRepository;
  onboardingRepository: OnboardingRepository;
  missionRepository: MissionRepository;
  coachRepository: CoachRepository;
  bodyRepository: BodyRepository;
  /** The meals and the shared dishes. Without it no dish is suggested. */
  nutritionRepository?: ScheduleServiceDependencies["nutritionRepository"];
  /**
   * The materialized health state.
   *
   * The recovery state of the user is read from the latest snapshot, so the
   * plan of the week and the state the user sees never disagree.
   */
  healthRepository?: ScheduleServiceDependencies["healthRepository"];
  /**
   * The program of the user.
   *
   * The templates of the programs live in D1, so the product can edit a
   * template without a release. Without it the package templates are used.
   */
  program?: ScheduleServiceDependencies["program"];
  /** The model that writes a new dish when the data ran out. */
  mealAiProvider?: ScheduleServiceDependencies["mealAiProvider"];
  now: () => Date;
  scheduleConfig?: ScheduleConfig;
  aiProvider?: ScheduleServiceDependencies["aiProvider"];
  /**
   * The guard of the paid features.
   *
   * The guard meters the AI wording of the schedule. It is optional so that
   * the routes stay usable without billing.
   */
  guard?: FeatureGuard | null;
};

/**
 * Build the schedule routes.
 *
 * The routes are built per request, because they need the Worker bindings.
 */
export function createScheduleRoutes(options: ScheduleRoutesOptions) {
  const app = new Hono<ScheduleEnv>();

  const dependencies: ScheduleRouteDependencies = {
    service: new ScheduleService({
      repository: options.repository,
      onboardingRepository: options.onboardingRepository,
      missionRepository: options.missionRepository,
      coachRepository: options.coachRepository,
      bodyRepository: options.bodyRepository,
      nutritionRepository: options.nutritionRepository ?? null,
      healthRepository: options.healthRepository ?? null,
      program: options.program ?? null,
      mealAiProvider: options.mealAiProvider ?? null,
      aiProvider: options.aiProvider ?? null,
      config: options.scheduleConfig ?? resolveScheduleConfig({}),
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

  registerRoutes(app, SCHEDULE_ROUTES, dependencies);

  /**
   * The schedule answers with its own error codes.
   *
   * The app is mounted as a sub-app of the Worker, so it carries its own
   * error handler: a failure of the schedule never reaches the handler of the
   * Worker and never leaks an internal message.
   */
  app.onError((error) => {
    if (error instanceof ScheduleError) {
      return errorResponse(error.code, error.message, error.status);
    }

    /*
     * The guard refuses a feature that the plan does not carry with a
     * `SubscriptionError`. It is not a `ScheduleError`, so it used to be
     * reported as an internal failure and the client never showed the
     * prompt of the upgrade. The code of the plan keeps its code and its
     * status.
     */
    if (error instanceof SubscriptionError) {
      return errorResponse(error.code, error.message, error.status);
    }

    return errorResponse(
      "SCHEDULE_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  });

  return app;
}

export { resolver };
