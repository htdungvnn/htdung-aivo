import { Hono } from "hono";
import { resolver } from "hono-openapi";
import { profileBodySchema, profilePreferencesSchema } from "@aivo/validation";
import { z } from "zod";

import type { AuthRepository, OnboardingRepository } from "../../db/types";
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
import { ProfileError } from "./profile.errors";
import { ProfileService } from "./profile.service";

/** The environment of the profile routes. */
type ProfileEnv = { Variables: AuthVariables };

/** The schema of the preferences of the profile. */
const profilePreferencesResponseSchema = z.object({
  primaryGoal: z
    .enum([
      "LOSE_FAT",
      "BUILD_MUSCLE",
      "IMPROVE_FITNESS",
      "MAINTAIN_HEALTH",
      "BUILD_HEALTHIER_HABITS",
    ])
    .nullable(),
  targetWeightKg: z.number().nullable(),
  units: z.enum(["METRIC", "IMPERIAL"]),
  onboardingCompleted: z.boolean(),
});

/** The schema of the body of the profile. */
const profileBodyResponseSchema = z.object({
  age: z.number().nullable(),
  physiologicalProfile: z.enum(["FEMALE", "MALE"]).nullable(),
  heightCm: z.number().nullable(),
  weightKg: z.number().nullable(),
  units: z.enum(["METRIC", "IMPERIAL"]),
  nutrition: z
    .object({
      dailyCalories: z.number(),
      proteinGrams: z.number(),
      fatGrams: z.number(),
      carbohydrateGrams: z.number(),
    })
    .nullable(),
  hasPlan: z.boolean(),
});

/**
 * The dependencies of the profile routes.
 */
export type ProfileRouteDependencies = {
  service: ProfileService;
  authOptions: {
    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
};

/**
 * The routes of the profile feature.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const PROFILE_ROUTES: RouteSpecification<
  ProfileEnv,
  ProfileRouteDependencies
>[] = [
  /**
   * The preferences of the profile of the caller.
   */
  {
    method: "get",
    path: "/preferences",
    spec: {
      operationId: "readProfilePreferences",
      summary: "Read the preferences of the profile",
      description:
        "Returns the goal, the target weight and the unit system of the caller. The preferences of another user are never returned.",
      tags: ["Profile"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The preferences of the profile.",
          profilePreferencesResponseSchema,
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
        const preferences = await deps.service.getPreferences(auth.userId);
        return c.json(preferences);
      } catch (error) {
        if (error instanceof ProfileError) {
          return errorResponse(error.code, error.message, error.status);
        }
        return errorResponse(
          "PROFILE_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },

  /**
   * Store the preferences of the profile of the caller.
   */
  {
    method: "put",
    path: "/preferences",
    spec: {
      operationId: "updateProfilePreferences",
      summary: "Store the preferences of the profile",
      description:
        "Stores the goal, the target weight and the unit system of the caller. Only the fields the client sends are changed, so a client that leaves a field out never erases it.",
      tags: ["Profile"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(profilePreferencesSchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The stored preferences of the profile.",
          profilePreferencesResponseSchema,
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

      const parsed = profilePreferencesSchema.safeParse(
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
        const preferences = await deps.service.updatePreferences(
          auth.userId,
          parsed.data,
        );
        return c.json(preferences);
      } catch (error) {
        if (error instanceof ProfileError) {
          return errorResponse(error.code, error.message, error.status);
        }
        return errorResponse(
          "PROFILE_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },

  /**
   * The body of the profile of the caller.
   */
  {
    method: "get",
    path: "/body",
    spec: {
      operationId: "readProfileBody",
      summary: "Read the body of the profile",
      description:
        "Returns the age, the physiological profile, the height and the weight of the caller, with the daily nutrition target they produce. The body of another user is never returned.",
      tags: ["Profile"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse("The body of the profile.", profileBodyResponseSchema),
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
        return c.json(await deps.service.getBody(auth.userId));
      } catch (error) {
        if (error instanceof ProfileError) {
          return errorResponse(error.code, error.message, error.status);
        }
        return errorResponse(
          "PROFILE_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },

  /**
   * Store the body of the profile of the caller.
   */
  {
    method: "put",
    path: "/body",
    spec: {
      operationId: "updateProfileBody",
      summary: "Store the body of the profile",
      description:
        "Stores the age, the physiological profile, the height (cm) and the weight (kg) of the caller and recomputes the daily nutrition target of the plan. The training part of the plan is never changed. The values follow the ranges of the onboarding.",
      tags: ["Profile"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(profileBodySchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The stored body and its nutrition target.",
          profileBodyResponseSchema,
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

      const parsed = profileBodySchema.safeParse(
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
        return c.json(await deps.service.updateBody(auth.userId, parsed.data));
      } catch (error) {
        if (error instanceof ProfileError) {
          return errorResponse(error.code, error.message, error.status);
        }
        return errorResponse(
          "PROFILE_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },
];

/**
 * The options of the profile routes.
 */
export type ProfileRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: OnboardingRepository;
  now: () => Date;
};

/**
 * Build the profile routes.
 *
 * The routes are built per request, because they need the Worker bindings.
 */
export function createProfileRoutes(options: ProfileRoutesOptions) {
  const app = new Hono<ProfileEnv>();

  const dependencies: ProfileRouteDependencies = {
    service: new ProfileService({
      repository: options.repository,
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

  registerRoutes(app, PROFILE_ROUTES, dependencies);

  return app;
}
