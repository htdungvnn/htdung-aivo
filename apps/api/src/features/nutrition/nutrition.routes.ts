import { Hono } from "hono";

import type { NutritionRepository, OnboardingRepository } from "../../db/types";
import { getAuthContext, requireAuth } from "../../middleware/auth.middleware";
import type { AuthVariables } from "../../middleware/auth.middleware";
import { errorResponse } from "../../middleware/error.middleware";
import {
  createMealRequestSchema,
  mealPlanReplaceRequestSchema,
  mealPlanRequestSchema,
  nutritionScanRequestSchema,
  recommendationRequestSchema,
  updateMealRequestSchema,
} from "@aivo/validation";

import type { AuthConfig } from "../auth/auth.config";
import type { AuthRepository } from "../../db/types";
import { MealPlanService } from "./planning/meal-plan.service";
import { MealService } from "./diary/meal.service";
import { NutritionError, nutritionErrors } from "./nutrition.errors";
import { NutritionTargetService } from "./target.service";
import { RecommendationService } from "./recommendation/recommendation.service";
import { FoodScanService } from "./scan/food-scan.service";
import type { NutritionVisionProvider } from "./scan/food-vision.provider";
import { hashImage } from "./scan/image-hash";

export type NutritionRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: NutritionRepository;
  onboardingRepository: OnboardingRepository;
  provider: NutritionVisionProvider;
  /** The largest accepted image, in bytes. */
  maxImageBytes: number;
  /** The confidence below which the analysis needs a review. */
  confidenceThreshold: number;
  now: () => Date;
};

/**
 * Build the nutrition routes.
 *
 * Routes stay thin: they extract the request, validate the input, call the
 * service layer and map the result onto a response.
 */
export function createNutritionRoutes(options: NutritionRoutesOptions) {
  const app = new Hono<{ Variables: AuthVariables }>();

  app.onError((error) => {
    if (error instanceof NutritionError) {
      return errorResponse(error.code, error.message, error.status);
    }
    return errorResponse("NUTRITION_INTERNAL_ERROR", "Something went wrong. Please try again.", 500);
  });

  const targetService = new NutritionTargetService(options.onboardingRepository);
  const mealService = new MealService({
    repository: options.repository,
    targetService,
    now: options.now,
  });
  const scanService = new FoodScanService({
    repository: options.repository,
    provider: options.provider,
    confidenceThreshold: options.confidenceThreshold,
    now: options.now,
    hashImage,
  });
  const recommendationService = new RecommendationService({
    repository: options.repository,
    onboardingRepository: options.onboardingRepository,
    targetService,
    mealService,
    now: options.now,
  });
  const planService = new MealPlanService({
    repository: options.repository,
    onboardingRepository: options.onboardingRepository,
    targetService,
    now: options.now,
  });

  const authOptions = {
    repository: options.authRepository,
    sessionSecret: options.config.sessionSecret,
    sessionTtlMinutes: options.config.sessionTtlMinutes,
    cookieName: options.config.sessionCookieName,
    now: options.now,
  };

  /**
   * Read the image of a multipart request.
   *
   * @throws NutritionError when the image is missing, too large or of an
   * unsupported type.
   */
  function readImage(form: FormData | null) {
    const file = form?.get("image");
    if (!file || typeof file === "string") {
      throw nutritionErrors.invalidRequest("A photo is required.");
    }

    if (file.size > options.maxImageBytes) {
      throw nutritionErrors.imageTooLarge();
    }
    if (!file.type.startsWith("image/")) {
      throw nutritionErrors.imageUnsupported();
    }

    return file;
  }

  /**
   * Analyse a photo of a meal.
   */
  app.post("/scans", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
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
      mealType: form?.get("mealType"),
    });
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", "The meal type is invalid.", 400);
    }

    const auth = getAuthContext(c);

    try {
      const file = readImage(form);
      const scan = await scanService.analyze({
        userId: auth.userId,
        imageBytes: new Uint8Array(await file.arrayBuffer()),
        mediaType: file.type,
        mealType: parsed.data.mealType,
      });
      return c.json(scan);
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * Read a scan of the user.
   */
  app.get("/scans/:id", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const auth = getAuthContext(c);

    try {
      const scan = await scanService.getScan(auth.userId, c.req.param("id"));
      return c.json(scan);
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * Log a meal, from a confirmed scan or by hand.
   */
  app.post("/meals", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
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
        ? await mealService.confirmScan(auth.userId, parsed.data.scanId, parsed.data.foods)
        : await mealService.createManual(auth.userId, {
            type: parsed.data.type,
            foods: parsed.data.foods,
            ...(parsed.data.consumedAt === undefined
              ? {}
              : { consumedAt: parsed.data.consumedAt }),
          });
      return c.json(meal, 201);
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * Update the foods of a meal.
   */
  app.put("/meals/:id", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const body = await c.req.json().catch(() => null);
    const parsed = updateMealRequestSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", "The meal is invalid.", 400);
    }
    if (!parsed.data.foods) {
      return errorResponse("INVALID_REQUEST", "A meal needs at least one food.", 400);
    }

    const auth = getAuthContext(c);

    try {
      const meal = await mealService.update(auth.userId, c.req.param("id"), {
        type: parsed.data.type ?? "LUNCH",
        foods: parsed.data.foods,
        ...(parsed.data.consumedAt === undefined
          ? {}
          : { consumedAt: parsed.data.consumedAt }),
      });
      return c.json(meal);
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * Delete a meal.
   */
  app.delete("/meals/:id", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const auth = getAuthContext(c);

    try {
      await mealService.delete(auth.userId, c.req.param("id"));
      return c.json({ deleted: true });
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * The nutrition of a day.
   */
  app.get("/today", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const auth = getAuthContext(c);
    const date = c.req.query("date") ?? new Date(options.now()).toISOString().slice(0, 10);

    try {
      const today = await mealService.getToday(auth.userId, date);
      return c.json(today);
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * The meals of a date range.
   */
  app.get("/history", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const auth = getAuthContext(c);
    const today = new Date(options.now()).toISOString().slice(0, 10);
    const from = c.req.query("from") ?? today;
    const to = c.req.query("to") ?? today;

    try {
      const meals = await mealService.listHistory(auth.userId, from, to);
      return c.json({ meals });
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * Search the curated food library.
   */
  app.get("/foods", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const query = c.req.query("query") ?? "";
    const foods = await mealService.searchFoods(query);

    return c.json({
      foods: foods.map((food) => ({
        id: food.id,
        name: food.name,
        nameEn: food.nameEn,
        category: food.category,
        typicalServingGrams: food.typicalServingGrams,
        nutritionPer100g: food.per100g,
        price:
          food.priceVnd === undefined
            ? null
            : {
                amount: food.priceVnd,
                currency: "VND",
                source: "CURATED_ESTIMATE",
                observedAt: food.priceObservedAt ?? null,
              },
      })),
    });
  });

  /**
   * The meal recommendations for the next meal.
   */
  app.post("/recommendations", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const body = await c.req.json().catch(() => null);
    const parsed = recommendationRequestSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", "The recommendation request is invalid.", 400);
    }

    const auth = getAuthContext(c);

    try {
      const response = await recommendationService.recommend(auth.userId, {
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
      });
      return c.json(response);
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * Create a meal plan.
   */
  app.post("/meal-plans", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const body = await c.req.json().catch(() => null);
    const parsed = mealPlanRequestSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", "The meal plan request is invalid.", 400);
    }

    const auth = getAuthContext(c);

    try {
      const plan = await planService.create(auth.userId, parsed.data);
      return c.json(plan, 201);
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * The meal plans of the user.
   */
  app.get("/meal-plans", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const auth = getAuthContext(c);

    try {
      const plans = await planService.list(auth.userId);
      return c.json({ plans });
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * Read a meal plan.
   */
  app.get("/meal-plans/:id", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const auth = getAuthContext(c);

    try {
      const plan = await planService.get(auth.userId, c.req.param("id"));
      return c.json(plan);
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * Replace a planned meal.
   */
  app.post("/meal-plans/:id/meals/:mealId/replace", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const body = await c.req.json().catch(() => null);
    const parsed = mealPlanReplaceRequestSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", "The replacement request is invalid.", 400);
    }

    const auth = getAuthContext(c);

    try {
      const plan = await planService.replace(
        auth.userId,
        c.req.param("id"),
        c.req.param("mealId"),
        parsed.data.reason,
      );
      return c.json(plan);
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * Mark a planned meal as eaten.
   */
  app.post("/meal-plans/:id/meals/:mealId/complete", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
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
      const plan = await planService.complete(
        auth.userId,
        c.req.param("id"),
        c.req.param("mealId"),
        resolved,
      );
      return c.json(plan);
    } catch (error) {
      if (error instanceof NutritionError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "NUTRITION_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  return app;
}
