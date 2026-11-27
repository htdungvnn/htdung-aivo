import { Hono } from "hono";
import {
  completePlannedMealRequestSchema,
  createMealRequestSchema,
  dailyNutritionQuerySchema,
  dailyNutritionSchema,
  foodSearchQuerySchema,
  foodSearchResponseSchema,
  deletedMealResponseSchema,
  foodScanPolicySchema,
  foodScanSchema,
  mealHistoryQuerySchema,
  mealHistoryResponseSchema,
  mealPlanListResponseSchema,
  mealPlanReplaceRequestSchema,
  mealPlanRequestSchema,
  mealPlanSchema,
  mealSchema,
  nutritionDiaryQuerySchema,
  nutritionDiarySchema,
  nutritionScanRequestSchema,
  recommendationRequestSchema,
  recommendationResponseSchema,
  updateMealRequestSchema,
} from "@aivo/validation";
import { resolver } from "hono-openapi";

import { currentMealSlot, hourInTimeZone } from "@aivo/analytics";
import { effectivePrice } from "@aivo/nutrition-content";

import type {
  CatalogRepository,
  NutritionRepository,
  OnboardingRepository,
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
import type { AuthRepository, HealthRepository } from "../../db/types";
import { SubscriptionError } from "../billing/billing.errors";
import type { FeatureGuard } from "../billing/billing.guard";
import type { HealthSnapshotService } from "../health/health-snapshot.service";
import { MealPlanService } from "./planning/meal-plan.service";
import { MealService } from "./diary/meal.service";
import { NutritionDiaryService } from "./diary/nutrition-diary.service";
import { localDate } from "./diary/meal.service";
import { NutritionError, nutritionErrors } from "./nutrition.errors";
import { NutritionTargetService } from "./target.service";
import { RecommendationService } from "./recommendation/recommendation.service";
import { FoodScanService } from "./scan/food-scan.service";
import {
  PHOTO_RETENTION_DAYS,
  type PhotoRetention,
} from "./scan/food-scan.service";
import type { NutritionVisionProvider } from "./scan/food-vision.provider";
import type { FoodNutritionEstimator } from "./scan/food-estimate.provider";
import type { MealPhotoStore } from "./scan/meal-photo.store";
import type { MealNutritionReestimator } from "./scan/meal-reestimation.provider";
import { hashImage } from "./scan/image-hash";

export type NutritionRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: NutritionRepository;
  onboardingRepository: OnboardingRepository;
  /**
   * The repository of the materialized health state.
   *
   * The target that is in force is the one of the latest snapshot. It is
   * optional so that the routes stay usable without the health feature.
   */
  healthRepository?: HealthRepository | null;
  /**
   * The recomputer of the materialized health state.
   *
   * It is optional so that the routes stay usable without the health
   * feature.
   */
  healthSnapshotService?: HealthSnapshotService | null;
  provider: NutritionVisionProvider;
  /** The estimator of the foods the library does not know. Optional. */
  estimator?: FoodNutritionEstimator | null;
  /**
   * The recalculator of the nutrition of a meal from its photo. Optional.
   */
  reestimator?: MealNutritionReestimator | null;
  /**
   * The store of the photos of the meals. Optional.
   */
  photoStore?: MealPhotoStore | null;
  /**
   * The catalog of the common data of the product.
   *
   * The catalog holds the images of the dishes of the curated library. It is
   * optional so that the routes stay usable without it: a dish without a
   * picture is still a valid recommendation.
   */
  catalogRepository?: CatalogRepository | null;
  /** The largest accepted image, in bytes. */
  maxImageBytes: number;
  /** The confidence below which the analysis needs a review. */
  confidenceThreshold: number;
  now: () => Date;
  /**
   * The time zone of the user.
   *
   * The day of the diary belongs to the user and not to the server. The
   * client sends the time zone it reads, and this value is the fallback.
   */
  timeZone?: string;
  /**
   * The guard of the paid features.
   *
   * The guard meters the AI features of the nutrition domain. It is optional
   * so that the routes stay usable without billing.
   */
  guard?: FeatureGuard | null;
};

/** The environment of the nutrition routes. */
type NutritionEnv = { Variables: AuthVariables };

/**
 * Map a failure of the nutrition feature onto a public response.
 *
 * The quota of a plan is a refusal and not a failure: the guard answers
 * `BILLING_QUOTA_EXCEEDED` (402) or `BILLING_FEATURE_LOCKED` (403), and the
 * client builds its upgrade prompt from the code. Every other failure is
 * reported as an internal error, and its message never reaches the client.
 */
function nutritionErrorResponse(error: unknown): Response {
  if (error instanceof NutritionError) {
    return errorResponse(error.code, error.message, error.status);
  }

  if (error instanceof SubscriptionError) {
    return errorResponse(error.code, error.message, error.status);
  }

  return errorResponse(
    "NUTRITION_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
    500,
  );
}

/**
 * Read what the plan of the user does with the photo of a scan.
 *
 * The plan is the source of truth: a plan that carries the reports keeps the
 * photo for a month, the other plans analyse it and drop it right away. The
 * answer is never guessed, so the client never promises a photo it will not
 * show again.
 *
 * A failed lookup falls back to the honest answer: the photo is dropped.
 */
async function photoRetentionOf(
  guard: FeatureGuard | null,
  userId: string,
): Promise<PhotoRetention> {
  if (!guard) {
    return { kept: false, days: null };
  }

  try {
    const keeps = await guard.isEnabled(userId, "NUTRITION_REPORT");

    return keeps
      ? { kept: true, days: PHOTO_RETENTION_DAYS }
      : { kept: false, days: 0 };
  } catch {
    // The plan could not be read: the photo is treated as dropped, so the
    // user is never told about a photo that may not exist.
    return { kept: false, days: 0 };
  }
}

/**
 * The dependencies of the nutrition routes.
 *
 * The services are built per request, because they need the Worker bindings.
 */
export type NutritionRouteDependencies = {
  mealService: MealService;
  diaryService: NutritionDiaryService;
  scanService: FoodScanService;
  recommendationService: RecommendationService;
  planService: MealPlanService;
  /**
   * The catalog of the common data of the product.
   *
   * The catalog holds the observations of the prices. It is optional so that
   * the routes stay usable without it: a food without an observation falls
   * back to the price of the package.
   */
  catalogRepository: CatalogRepository | null;
  /**
   * The store of the photos of the meals.
   *
   * It is optional: without it the photo route answers that no photo
   * exists.
   */
  photoStore: MealPhotoStore | null;
  /**
   * The guard of the paid features.
   *
   * The guard reads the plan of the user, so the routes can tell the truth
   * about what happens to the photo of a scan.
   */
  guard?: FeatureGuard | null;
  authOptions: {
    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
  maxImageBytes: number;
  /** The clock of the routes. */
  now: () => Date;
  /**
   * The time zone of the user.
   *
   * The day of the diary belongs to the user and not to the server, so the
   * endpoint falls back to the time zone of the product when the client does
   * not send one.
   */
  timeZone: string;
};

/**
 * The routes of the nutrition feature.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const NUTRITION_ROUTES: RouteSpecification<
  NutritionEnv,
  NutritionRouteDependencies
>[] = [
  /**
   * Analyse a photo of a meal.
   */
  {
    method: "post",
    path: "/scans",
    spec: {
      operationId: "createFoodScan",
      summary: "Analyse a photo of a meal",
      description:
        "Identifies the foods on the photo and estimates their nutrition. The result waits for the confirmation of the user, so a scan never changes the diary on its own.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              properties: {
                mealType: {
                  type: "string",
                  enum: ["BREAKFAST", "LUNCH", "DINNER", "SNACK"],
                },
                tz: { type: "string" },
                image: { type: "string", format: "binary" },
              },
              required: ["image"],
            },
          },
        },
      },
      responses: {
        200: jsonResponse("The identified foods.", foodScanSchema),
        400: errorResponses[400],
        401: errorResponses[401],
        402: errorResponses[402],
        403: errorResponses[403],
        413: errorResponses[413],
        415: errorResponses[415],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const contentType = c.req.header("content-type") ?? "";
      if (!contentType.includes("multipart/form-data")) {
        return errorResponse("INVALID_REQUEST", "A photo is required.", 400);
      }

      // The body is parsed once, because the meal type and the photo live in
      // the same multipart body.
      const form = await c.req.formData().catch(() => null);

      const parsed = nutritionScanRequestSchema.safeParse({
        mealType: form?.get("mealType") ?? undefined,
        tz: form?.get("tz") ?? undefined,
      });
      if (!parsed.success) {
        return errorResponse(
          "INVALID_REQUEST",
          "The meal type is invalid.",
          400,
        );
      }

      const auth = getAuthContext(c);

      const timeZone = parsed.data.tz ?? deps.timeZone;
      const hour = hourInTimeZone(deps.now(), timeZone) ?? 0;

      /**
       * The slot of the meal.
       *
       * The user photographs the dish before he knows when he will eat it,
       * so the slot is chosen at the confirmation. Without a slot the
       * server uses the slot the day expects right now, so the analysis is
       * still made against a sensible meal.
       */
      const mealType =
        parsed.data.mealType ?? currentMealSlot({ hour }) ?? "LUNCH";

      try {
        const file = readImage(form, deps.maxImageBytes);
        const scan = await deps.scanService.analyze({
          userId: auth.userId,
          imageBytes: new Uint8Array(await file.arrayBuffer()),
          mediaType: file.type,
          mealType,
          photoRetention: await photoRetentionOf(
            deps.guard ?? null,
            auth.userId,
          ),
        });
        return c.json(scan);
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },


  /**
   * Read the policy of the scan of the food.
   *
   * The screen of the scan shows what the plan of the user does with the
   * photo before the photo is taken. The answer comes from the entitlements
   * of the server, so the card never promises a photo that will be dropped.
   */
  {
    method: "get",
    path: "/scans/policy",
    spec: {
      operationId: "readFoodScanPolicy",
      summary: "Read the policy of the food scan",
      description:
        "Returns the plan of the signed in user, what that plan does with the photo of a scan and whether the plan may still run a scan.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse("The policy of the scan.", foodScanPolicySchema),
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

      try {
        const retention = await photoRetentionOf(
          deps.guard ?? null,
          auth.userId,
        );
        const scanEnabled = deps.guard
          ? await deps.guard.isEnabled(auth.userId, "NUTRITION_SCAN")
          : true;
        const plan = deps.guard
          ? await deps.guard.planOf(auth.userId)
          : "FREE";

        return c.json({
          plan,
          photoKept: retention.kept,
          photoRetentionDays: retention.days,
          scanEnabled,
        });
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * Read a scan of the user.
   */
  {
    method: "get",
    path: "/scans/:id",
    spec: {
      operationId: "readFoodScan",
      summary: "Read a food scan",
      description: "Returns a scan of the signed in user.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id"]),
      responses: {
        200: jsonResponse("The scan.", foodScanSchema),
        401: errorResponses[401],
        404: errorResponses[404],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      try {
        const scan = await deps.scanService.getScan(
          auth.userId,
          pathParameter(c, "id"),
          await photoRetentionOf(deps.guard ?? null, auth.userId),
        );
        return c.json(scan);
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * Log a meal, from a confirmed scan or by hand.
   */
  {
    method: "post",
    path: "/meals",
    spec: {
      operationId: "createMeal",
      summary: "Log a meal",
      description:
        "Logs a meal, either from a confirmed scan or with the foods the user entered by hand. The nutrition of the meal is always the sum of the nutrition of its foods.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": { schema: resolver(createMealRequestSchema) },
        },
      },
      responses: {
        201: jsonResponse("The logged meal.", mealSchema),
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

      const body = await c.req.json().catch(() => null);
      const parsed = createMealRequestSchema.safeParse(body);
      if (!parsed.success) {
        return errorResponse("INVALID_REQUEST", "The meal is invalid.", 400);
      }

      const auth = getAuthContext(c);

      try {
        const meal = parsed.data.scanId
          ? await deps.mealService.confirmScan(
              auth.userId,
              parsed.data.scanId,
              parsed.data.foods,
              parsed.data.type,
            )
          : await deps.mealService.createManual(auth.userId, {
              type: parsed.data.type,
              foods: parsed.data.foods,
              ...(parsed.data.consumedAt === undefined
                ? {}
                : { consumedAt: parsed.data.consumedAt }),
            });
        return c.json(meal, 201);
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * Update the foods of a meal.
   */
  {
    method: "put",
    path: "/meals/:id",
    spec: {
      operationId: "updateMeal",
      summary: "Update a logged meal",
      description:
        "Replaces the foods of a logged meal and recalculates its nutrition.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id"]),
      requestBody: {
        required: true,
        content: {
          "application/json": { schema: resolver(updateMealRequestSchema) },
        },
      },
      responses: {
        200: jsonResponse("The updated meal.", mealSchema),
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

      const body = await c.req.json().catch(() => null);
      const parsed = updateMealRequestSchema.safeParse(body);
      if (!parsed.success) {
        return errorResponse("INVALID_REQUEST", "The meal is invalid.", 400);
      }
      if (!parsed.data.foods) {
        return errorResponse(
          "INVALID_REQUEST",
          "A meal needs at least one food.",
          400,
        );
      }

      const auth = getAuthContext(c);

      try {
        const meal = await deps.mealService.update(
          auth.userId,
          pathParameter(c, "id"),
          {
            type: parsed.data.type ?? "LUNCH",
            foods: parsed.data.foods,
            ...(parsed.data.consumedAt === undefined
              ? {}
              : { consumedAt: parsed.data.consumedAt }),
          },
        );
        return c.json(meal);
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * Delete a meal.
   */
  {
    method: "delete",
    path: "/meals/:id",
    spec: {
      operationId: "deleteMeal",
      summary: "Delete a logged meal",
      description: "Removes a meal from the diary of the signed in user.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id"]),
      responses: {
        200: jsonResponse("The meal was deleted.", deletedMealResponseSchema),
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
        await deps.mealService.delete(auth.userId, pathParameter(c, "id"));
        return c.json({ deleted: true });
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * The photo of a logged meal.
   */
  {
    method: "get",
    path: "/meals/:id/photo",
    spec: {
      operationId: "readMealPhoto",
      summary: "Read the photo of a logged meal",
      description:
        "Returns the photo of a meal of the signed in user. The photo is deleted after a month, so a meal of an older period answers with 404.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id"]),
      responses: {
        200: {
          description: "The photo of the meal.",
          content: {
            "image/jpeg": { schema: { type: "string", format: "binary" } },
            "image/png": { schema: { type: "string", format: "binary" } },
          },
        },
        401: errorResponses[401],
        404: errorResponses[404],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      try {
        const photo = await deps.mealService.readPhoto(
          auth.userId,
          pathParameter(c, "id"),
        );

        if (!photo) {
          throw nutritionErrors.photoNotFound();
        }

        return c.body(photo.bytes as unknown as ArrayBuffer, 200, {
          "Content-Type": photo.mediaType,
          // The photo is health data of one user: it is never cached by a
          // shared proxy.
          "Cache-Control": "private, max-age=3600",
        });
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * The state of the nutrition of the day.
   *
   * The endpoint answers with everything the nutrition home needs in one
   * read: the nutrition of the day, the meals of the day, the slot the day
   * expects right now, the state of the meal plan and the foods the user
   * ate recently.
   */
  {
    method: "get",
    path: "/diary",
    spec: {
      operationId: "readNutritionDiary",
      summary: "Read the diary of the day",
      description:
        "Returns the state of the nutrition of a day: what the user ate, the target of the day, the meals of the day, the slot the day expects right now, the state of the meal plan and the foods the user ate recently. Without a date the current day is used.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      parameters: queryParameters(nutritionDiaryQuerySchema),
      responses: {
        200: jsonResponse("The diary of the day.", nutritionDiarySchema),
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

      const parsed = nutritionDiaryQuerySchema.safeParse({
        date: c.req.query("date"),
        tz: c.req.query("tz"),
      });

      if (!parsed.success) {
        return errorResponse("INVALID_REQUEST", "The request is invalid.", 400);
      }

      const timeZone = parsed.data.tz ?? deps.timeZone;
      const date =
        parsed.data.date ?? localDate(deps.now().toISOString(), timeZone);

      try {
        const diary = await deps.diaryService.getDiary(
          auth.userId,
          date,
          timeZone,
        );
        return c.json(diary);
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * The nutrition of a day.
   */
  {
    method: "get",
    path: "/today",
    spec: {
      operationId: "readDailyNutrition",
      summary: "Read the nutrition of a day",
      description:
        "Returns what the user ate, the target of the day and what is left. Without a date the current day is used.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      parameters: queryParameters(dailyNutritionQuerySchema),
      responses: {
        200: jsonResponse("The nutrition of the day.", dailyNutritionSchema),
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
      const date =
        c.req.query("date") ?? new Date(deps.now()).toISOString().slice(0, 10);

      try {
        const today = await deps.mealService.getToday(auth.userId, date);
        return c.json(today);
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * The meals of a date range.
   */
  {
    method: "get",
    path: "/history",
    spec: {
      operationId: "readMealHistory",
      summary: "Read the meals of a date range",
      description:
        "Returns the meals between two dates. Without a range the current day is used.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      parameters: queryParameters(mealHistoryQuerySchema),
      responses: {
        200: jsonResponse("The meals of the range.", mealHistoryResponseSchema),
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
      const today = new Date(deps.now()).toISOString().slice(0, 10);
      const from = c.req.query("from") ?? today;
      const to = c.req.query("to") ?? today;

      try {
        const meals = await deps.mealService.listHistory(auth.userId, from, to);
        return c.json({ meals });
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * Search the curated food library.
   */
  {
    method: "get",
    path: "/foods",
    spec: {
      operationId: "searchFoods",
      summary: "Search the food library",
      description:
        "Searches the curated food library. The result is used to correct a food the AI could not identify.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      parameters: queryParameters(foodSearchQuerySchema),
      responses: {
        200: jsonResponse("The matching foods.", foodSearchResponseSchema),
        401: errorResponses[401],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const query = c.req.query("query") ?? "";
      const foods = await deps.mealService.searchFoods(query);

      // The price of a food is the latest observation of the seed, and the
      // price of the package is the fallback. The rule is a pure function of
      // `packages/nutrition-content`, so the route only reads the rows and
      // never decides which price wins.
      const observations = await deps.catalogRepository
        ?.listPriceObservationsFor(foods.map((food) => food.id))
        .catch(() => []);

      const prices = new Map(
        (observations ?? []).map((observation) => [
          observation.foodId,
          observation,
        ]),
      );

      return c.json({
        foods: foods.map((food) => {
          const price = effectivePrice(
            food,
            prices.get(food.id) ? [prices.get(food.id)!] : [],
          );

          return {
            id: food.id,
            name: food.name,
            nameEn: food.nameEn,
            category: food.category,
            typicalServingGrams: food.typicalServingGrams,
            nutritionPer100g: food.per100g,
            price:
              price === null
                ? null
                : {
                    amount: price.priceVnd,
                    currency: "VND",
                    source: price.source,
                    observedAt: price.observedAt,
                  },
          };
        }),
      });
    },
  },

  /**
   * The meal recommendations for the next meal.
   */
  {
    method: "post",
    path: "/recommendations",
    spec: {
      operationId: "createMealRecommendations",
      summary: "Recommend a meal",
      description:
        "Ranks the meals of the curated library against the budget, the preparation time and the dietary restrictions of the user. The constraints are hard: a dish that breaks one of them is never returned.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": { schema: resolver(recommendationRequestSchema) },
        },
      },
      responses: {
        200: jsonResponse(
          "The ranked recommendations.",
          recommendationResponseSchema,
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

      const body = await c.req.json().catch(() => null);
      const parsed = recommendationRequestSchema.safeParse(body);
      if (!parsed.success) {
        return errorResponse(
          "INVALID_REQUEST",
          "The recommendation request is invalid.",
          400,
        );
      }

      const auth = getAuthContext(c);

      try {
        const response = await deps.recommendationService.recommend(
          auth.userId,
          {
            mealType: parsed.data.mealType,
            ...(parsed.data.budgetAmount === undefined
              ? {}
              : { budgetAmount: parsed.data.budgetAmount }),
            ...(parsed.data.maxTimeMinutes === undefined
              ? {}
              : { maxTimeMinutes: parsed.data.maxTimeMinutes }),
            ...(parsed.data.cookingPreference === undefined
              ? {}
              : { cookingPreference: parsed.data.cookingPreference }),
            ...(parsed.data.excludeMealIds === undefined
              ? {}
              : { excludeMealIds: parsed.data.excludeMealIds }),
          },
        );
        return c.json(response);
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * Create a meal plan.
   */
  {
    method: "post",
    path: "/meal-plans",
    spec: {
      operationId: "createMealPlan",
      summary: "Create a meal plan",
      description:
        "Builds a meal plan for a day or a week. The request is idempotent: the same request returns the plan that already exists.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": { schema: resolver(mealPlanRequestSchema) },
        },
      },
      responses: {
        201: jsonResponse("The created plan.", mealPlanSchema),
        400: errorResponses[400],
        401: errorResponses[401],
        409: errorResponses[409],
        422: errorResponses[422],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const body = await c.req.json().catch(() => null);
      const parsed = mealPlanRequestSchema.safeParse(body);
      if (!parsed.success) {
        return errorResponse(
          "INVALID_REQUEST",
          "The meal plan request is invalid.",
          400,
        );
      }

      const auth = getAuthContext(c);

      try {
        const plan = await deps.planService.create(auth.userId, parsed.data);
        return c.json(plan, 201);
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * The meal plans of the user.
   */
  {
    method: "get",
    path: "/meal-plans",
    spec: {
      operationId: "listMealPlans",
      summary: "List the meal plans",
      description:
        "Returns the meal plans of the signed in user, newest first.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse("The meal plans.", mealPlanListResponseSchema),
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

      try {
        const plans = await deps.planService.list(auth.userId);
        return c.json({ plans });
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * Read a meal plan.
   */
  {
    method: "get",
    path: "/meal-plans/:id",
    spec: {
      operationId: "readMealPlan",
      summary: "Read a meal plan",
      description: "Returns a meal plan of the signed in user.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id"]),
      responses: {
        200: jsonResponse("The meal plan.", mealPlanSchema),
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
        const plan = await deps.planService.get(
          auth.userId,
          pathParameter(c, "id"),
        );
        return c.json(plan);
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * Replace a planned meal.
   */
  {
    method: "post",
    path: "/meal-plans/:id/meals/:mealId/replace",
    spec: {
      operationId: "replacePlannedMeal",
      summary: "Replace a planned meal",
      description:
        "Replaces a planned meal with another one. The replacement must satisfy the same constraints as the meal it replaces.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id", "mealId"]),
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(mealPlanReplaceRequestSchema),
          },
        },
      },
      responses: {
        200: jsonResponse("The updated plan.", mealPlanSchema),
        400: errorResponses[400],
        401: errorResponses[401],
        404: errorResponses[404],
        422: errorResponses[422],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const body = await c.req.json().catch(() => null);
      const parsed = mealPlanReplaceRequestSchema.safeParse(body);
      if (!parsed.success) {
        return errorResponse(
          "INVALID_REQUEST",
          "The replacement request is invalid.",
          400,
        );
      }

      const auth = getAuthContext(c);

      try {
        const plan = await deps.planService.replace(
          auth.userId,
          pathParameter(c, "id"),
          pathParameter(c, "mealId"),
          parsed.data.reason,
        );
        return c.json(plan);
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },

  /**
   * Mark a planned meal as eaten.
   */
  {
    method: "post",
    path: "/meal-plans/:id/meals/:mealId/complete",
    spec: {
      operationId: "completePlannedMeal",
      summary: "Mark a planned meal as eaten",
      description:
        "Marks a planned meal as eaten. When the user ate something else, the actual meal is logged so that the diary shows what really happened.",
      tags: ["Nutrition"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["id", "mealId"]),
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: resolver(completePlannedMealRequestSchema),
          },
        },
      },
      responses: {
        200: jsonResponse("The updated plan.", mealPlanSchema),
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

      const body = await c.req.json().catch(() => ({}));
      const actualMealId =
        body && typeof body === "object" && "actualMealId" in body
          ? String((body as { actualMealId?: unknown }).actualMealId ?? "")
          : "";
      const resolved = actualMealId.length > 0 ? actualMealId : null;

      const auth = getAuthContext(c);

      try {
        const plan = await deps.planService.complete(
          auth.userId,
          pathParameter(c, "id"),
          pathParameter(c, "mealId"),
          resolved,
        );
        return c.json(plan);
      } catch (error) {
        return nutritionErrorResponse(error);
      }
    },
  },
];

/**
 * Read the image of a multipart request.
 *
 * @throws NutritionError when the image is missing, too large or of an
 * unsupported type.
 */
function readImage(form: FormData | null, maxImageBytes: number) {
  const file = form?.get("image");
  if (!file || typeof file === "string") {
    throw nutritionErrors.invalidRequest("A photo is required.");
  }

  if (file.size > maxImageBytes) {
    throw nutritionErrors.imageTooLarge();
  }
  if (!file.type.startsWith("image/")) {
    throw nutritionErrors.imageUnsupported();
  }

  return file;
}

/**
 * Build the nutrition routes.
 *
 * Routes stay thin: they extract the request, validate the input, call the
 * service layer and map the result onto a response.
 */
export function createNutritionRoutes(options: NutritionRoutesOptions) {
  const app = new Hono<NutritionEnv>();

  app.onError((error) => {
    return nutritionErrorResponse(error);
  });

  const targetService = new NutritionTargetService(
    options.onboardingRepository,
    options.healthRepository ?? null,
  );
  const mealService = new MealService({
    repository: options.repository,
    targetService,
    now: options.now,
    photoStore: options.photoStore ?? null,
    reestimator: options.reestimator ?? null,
    guard: options.guard ?? null,
    healthSnapshot: options.healthSnapshotService ?? null,
  });

  const planService = new MealPlanService({
    repository: options.repository,
    onboardingRepository: options.onboardingRepository,
    targetService,
    now: options.now,
    catalogRepository: options.catalogRepository ?? null,
    guard: options.guard ?? null,
  });

  const dependencies: NutritionRouteDependencies = {
    mealService,
    diaryService: new NutritionDiaryService({
      mealService,
      planService,
      now: options.now,
      timeZone: options.timeZone ?? "Asia/Ho_Chi_Minh",
    }),
    scanService: new FoodScanService({
      repository: options.repository,
      provider: options.provider,
      estimator: options.estimator ?? null,
      confidenceThreshold: options.confidenceThreshold,
      now: options.now,
      hashImage,
      guard: options.guard ?? null,
      photoStore: options.photoStore ?? null,
    }),
    recommendationService: new RecommendationService({
      repository: options.repository,
      onboardingRepository: options.onboardingRepository,
      targetService,
      mealService,
      now: options.now,
      catalogRepository: options.catalogRepository ?? null,
      guard: options.guard ?? null,
    }),
    planService,
    catalogRepository: options.catalogRepository ?? null,
    authOptions: {
      repository: options.authRepository,
      sessionSecret: options.config.sessionSecret,
      sessionTtlMinutes: options.config.sessionTtlMinutes,
      cookieName: options.config.sessionCookieName,
      now: options.now,
    },
    photoStore: options.photoStore ?? null,
    guard: options.guard ?? null,
    maxImageBytes: options.maxImageBytes,
    now: options.now,
    timeZone: options.timeZone ?? "Asia/Ho_Chi_Minh",
  };

  registerRoutes(app, NUTRITION_ROUTES, dependencies);

  return app;
}
