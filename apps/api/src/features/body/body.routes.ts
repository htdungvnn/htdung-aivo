import { Hono } from "hono";
import { resolver } from "hono-openapi";
import {
  bodyMeasurementInputSchema,
  bodyMeasurementQuerySchema,
} from "@aivo/validation";
import { z } from "zod";

import type { BodyRepository } from "../../db/types";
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
import type { AuthRepository } from "../../db/types";
import { BodyService } from "./body.service";
import type { HealthSnapshotRecomputer } from "../health/health-snapshot.recomputer";

/** The environment of the body routes. */
type BodyEnv = { Variables: AuthVariables };

/** The schema of a measurement of the body. */
const bodyMeasurementSchema = z.object({
  id: z.string(),
  userId: z.string(),
  weightKg: z.number().min(20).max(400),
  bodyFatPercent: z.number().nullable(),
  waistCm: z.number().nullable(),
  measuredAt: z.string(),
  createdAt: z.string(),
});

/** The response of `GET /body/measurements`. */
const bodyMeasurementListSchema = z.object({
  measurements: z.array(bodyMeasurementSchema),
});

/**
 * The dependencies of the body routes.
 */
export type BodyRouteDependencies = {
  service: BodyService;
  authOptions: {
    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
};

/**
 * The routes of the body feature.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const BODY_ROUTES: RouteSpecification<
  BodyEnv,
  BodyRouteDependencies
>[] = [
  /**
   * Store a measurement of the body.
   */
  {
    method: "post",
    path: "/measurements",
    spec: {
      operationId: "createBodyMeasurement",
      summary: "Store a measurement of the body",
      description:
        "Stores a measurement of the weight of the user. The operation is idempotent on the moment of the measurement: the same measurement sent twice updates the existing one instead of creating a second one.",
      tags: ["Body"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(bodyMeasurementInputSchema),
          },
        },
      },
      responses: {
        201: jsonResponse("The stored measurement.", bodyMeasurementSchema),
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

      const parsed = bodyMeasurementInputSchema.safeParse(
        await c.req.json().catch(() => null),
      );

      if (!parsed.success) {
        return errorResponse(
          "INVALID_REQUEST",
          "The measurement is invalid.",
          400,
        );
      }

      const auth = getAuthContext(c);

      const measurement = await deps.service.createMeasurement(
        auth.userId,
        parsed.data,
      );

      return c.json(measurement, 201);
    },
  },

  /**
   * The measurements of the user.
   */
  {
    method: "get",
    path: "/measurements",
    spec: {
      operationId: "listBodyMeasurements",
      summary: "List the measurements of the body",
      description:
        "Lists the measurements of the weight of the user, oldest first. The measurements of another user are never returned.",
      tags: ["Body"],
      security: SESSION_SECURITY,
      parameters: queryParameters(bodyMeasurementQuerySchema),
      responses: {
        200: jsonResponse(
          "The measurements of the user.",
          bodyMeasurementListSchema,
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

      const parsed = bodyMeasurementQuerySchema.safeParse(c.req.query());

      if (!parsed.success) {
        return errorResponse("INVALID_REQUEST", "The query is invalid.", 400);
      }

      const auth = getAuthContext(c);

      const measurements = await deps.service.listMeasurements(
        auth.userId,
        parsed.data.from ?? null,
        parsed.data.to ?? null,
        parsed.data.limit ?? null,
      );

      return c.json({ measurements });
    },
  },
];

/**
 * The options of the body routes.
 */
export type BodyRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: BodyRepository;
  /**
   * The recomputer of the materialized health state.
   *
   * It is optional so that the routes stay usable without the health
   * feature.
   */
  healthSnapshotService?: HealthSnapshotRecomputer | null;
  now: () => Date;
  generateId?: () => string;
};

/**
 * Build the body routes.
 *
 * The routes are built per request, because they need the Worker bindings.
 */
export function createBodyRoutes(options: BodyRoutesOptions) {
  const app = new Hono<BodyEnv>();

  const dependencies: BodyRouteDependencies = {
    service: new BodyService({
      repository: options.repository,
      now: options.now,
      generateId: options.generateId ?? (() => crypto.randomUUID()),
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

  registerRoutes(app, BODY_ROUTES, dependencies);

  return app;
}