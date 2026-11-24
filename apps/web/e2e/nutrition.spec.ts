import type { Page, Route } from "@playwright/test";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

/**
 * The nutrition flow.
 *
 * The API is not running during the end-to-end suite, so the nutrition
 * requests are intercepted and answered with a small in-memory model. The
 * tests therefore verify the flow itself: the progress of the day, the scan
 * confirmation, the recommendations and the meal plan.
 */

const target = {
  calories: 1840,
  proteinGrams: 120,
  carbohydrateGrams: 210,
  fatGrams: 60,
  fiberGrams: 25,
  effectiveDate: "2026-11-12",
};

const meal = {
  id: "meal-1",
  userId: "user-1",
  type: "LUNCH",
  consumedAt: "2026-11-12T12:00:00.000Z",
  foods: [
    {
      id: "food-1",
      name: "Cơm trắng",
      nameEn: "Steamed rice",
      amount: { value: 180, unit: "GRAM" },
      grams: 180,
      nutrition: {
        calories: 234,
        protein: 4.9,
        carbohydrates: 51.5,
        fat: 0.4,
        fiber: 0.6,
      },
      source: "AIVO_CURATED",
      confidence: "HIGH",
    },
  ],
  nutrition: {
    calories: 234,
    protein: 4.9,
    carbohydrates: 51.5,
    fat: 0.4,
    fiber: 0.6,
  },
  source: "SCAN",
  scanId: "scan-1",
  createdAt: "2026-11-12T12:00:00.000Z",
};

const scan = {
  id: "scan-1",
  userId: "user-1",
  status: "NEEDS_CONFIRMATION",
  mealType: "LUNCH",
  candidates: [
    {
      id: "candidate-1",
      name: "steamed rice",
      localName: "Cơm trắng",
      amount: { value: 180, unit: "GRAM" },
      grams: 180,
      confidence: "HIGH",
      rawConfidence: 0.9,
      nutrition: {
        calories: 234,
        protein: 4.9,
        carbohydrates: 51.5,
        fat: 0.4,
        fiber: 0.6,
      },
      source: "AIVO_CURATED",
    },
  ],
  estimatedNutrition: {
    calories: 234,
    protein: 4.9,
    carbohydrates: 51.5,
    fat: 0.4,
    fiber: 0.6,
  },
  confidence: "HIGH",
  model: "stub-model",
  createdAt: "2026-11-12T12:00:00.000Z",
};

const plan = {
  id: "plan-1",
  userId: "user-1",
  period: "WEEK",
  budgetAmount: 700000,
  currency: "VND",
  days: [
    {
      date: "2026-11-12",
      dayIndex: 0,
      nutrition: {
        calories: 1800,
        protein: 110,
        carbohydrates: 200,
        fat: 55,
        fiber: 20,
      },
      estimatedCost: 95000,
      prepMinutes: 60,
      meals: [
        {
          id: "plan-meal-1",
          mealType: "BREAKFAST",
          dayIndex: 0,
          name: "Bánh mì ốp la",
          nameEn: "Fried egg baguette",
          nutrition: {
            calories: 420,
            protein: 18,
            carbohydrates: 46,
            fat: 16,
            fiber: 2,
          },
          price: {
            amount: 25000,
            currency: "VND",
            source: "CURATED_ESTIMATE",
            observedAt: "2026-11-01",
          },
          prepMinutes: 10,
          completed: false,
          completedMealId: null,
        },
      ],
    },
  ],
  createdAt: "2026-11-12T09:00:00.000Z",
};

const isApi = (url: URL) => url.port !== "4173" && url.port !== "5173";

/**
 * Answer a request with a JSON body.
 *
 * The API lives on another origin, so the response needs the CORS headers the
 * real API sends.
 */
async function fulfillJson(route: Route, status: number, body: unknown) {
  const origin = route.request().headers()["origin"] ?? "*";
  await route.fulfill({
    status,
    contentType: "application/json",
    headers: {
      "access-control-allow-origin": origin,
      "access-control-allow-credentials": "true",
    },
    body: JSON.stringify(body),
  });
}

/**
 * Intercept the nutrition endpoints with an in-memory model.
 */
async function mockNutrition(page: Page) {
  const model = {
    meals: [] as (typeof meal)[],
    plan: null as typeof plan | null,
  };

  /*
   * The home of the nutrition reads one endpoint: the diary of the day.
   *
   * The endpoint answers with the nutrition of the day, the meals of the
   * day, the slot the day expects, the state of the meal plan and the foods
   * the user ate recently. The screen does not read `/nutrition/today` and
   * `/nutrition/history` on its own any more.
   */
  await page.route(
    (url) => isApi(url) && url.pathname === "/nutrition/diary",
    async (route: Route) => {
      const consumed = model.meals.reduce(
        (total, entry) => ({
          calories: total.calories + entry.nutrition.calories,
          protein: total.protein + entry.nutrition.protein,
          carbohydrates: total.carbohydrates + entry.nutrition.carbohydrates,
          fat: total.fat + entry.nutrition.fat,
          fiber: total.fiber + entry.nutrition.fiber,
        }),
        { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 },
      );

      await fulfillJson(route, 200, {
        date: "2026-11-12",
        consumed,
        target,
        remaining: {
          calories: target.calories - consumed.calories,
          protein: target.proteinGrams - consumed.protein,
          carbohydrates: target.carbohydrateGrams - consumed.carbohydrates,
          fat: target.fatGrams - consumed.fat,
          fiber: target.fiberGrams - consumed.fiber,
        },
        meals: model.meals,
        expectedSlot: "LUNCH",
        remainingSlots: ["DINNER", "SNACK"],
        plan: model.plan
          ? {
              total: 1,
              eaten: model.meals.length,
              isEmpty: false,
              isComplete: false,
            }
          : null,
        recentFoods: [],
      });
    },
  );

  await page.route(
    (url) => isApi(url) && url.pathname === "/nutrition/today",
    async (route: Route) => {
      const consumed = model.meals.reduce(
        (total, entry) => ({
          calories: total.calories + entry.nutrition.calories,
          protein: total.protein + entry.nutrition.protein,
          carbohydrates: total.carbohydrates + entry.nutrition.carbohydrates,
          fat: total.fat + entry.nutrition.fat,
          fiber: total.fiber + entry.nutrition.fiber,
        }),
        { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 },
      );

      await fulfillJson(route, 200, {
        date: "2026-11-12",
        consumed,
        target,
        remaining: {
          calories: target.calories - consumed.calories,
          protein: target.proteinGrams - consumed.protein,
          carbohydrates: target.carbohydrateGrams - consumed.carbohydrates,
          fat: target.fatGrams - consumed.fat,
          fiber: target.fiberGrams - consumed.fiber,
        },
      });
    },
  );

  await page.route(
    (url) => isApi(url) && url.pathname === "/nutrition/history",
    async (route: Route) => {
      await fulfillJson(route, 200, { meals: model.meals });
    },
  );

  // The scan is read back from the server before the confirmation, so the
  // mock answers both the creation and the read of a scan.
  await page.route(
    (url) => isApi(url) && url.pathname.startsWith("/nutrition/scans"),
    async (route: Route) => {
      await fulfillJson(route, 200, scan);
    },
  );

  await page.route(
    (url) => isApi(url) && url.pathname === "/nutrition/meals",
    async (route: Route) => {
      const body = (route.request().postDataJSON() ?? {}) as { type?: string };
      model.meals = [
        {
          ...meal,
          type: (body.type ?? "LUNCH") as typeof meal.type,
        },
      ];
      await fulfillJson(route, 201, model.meals[0]);
    },
  );

  await page.route(
    (url) => isApi(url) && url.pathname === "/nutrition/recommendations",
    async (route: Route) => {
      await fulfillJson(route, 200, {
        remaining: {
          calories: 1200,
          protein: 60,
          carbohydrates: 140,
          fat: 40,
          fiber: 15,
        },
        recommendations: [
          {
            id: "meal-com-ga-xe",
            name: "Cơm gà xe",
            nameEn: "Grilled chicken rice",
            nutrition: {
              calories: 620,
              protein: 38,
              carbohydrates: 72,
              fat: 18,
              fiber: 3,
            },
            price: {
              amount: 38000,
              currency: "VND",
              source: "CURATED_ESTIMATE",
              observedAt: "2026-11-01",
            },
            prepMinutes: 25,
            reasons: ["HIGH_PROTEIN", "FITS_REMAINING_CALORIES"],
            score: 82.5,
          },
        ],
        infeasible: false,
        notice: null,
      });
    },
  );

  await page.route(
    (url) => isApi(url) && url.pathname.startsWith("/nutrition/meal-plans"),
    async (route: Route) => {
      if (route.request().method() === "POST") {
        model.plan = plan;
        await fulfillJson(route, 201, model.plan);

        return;
      }

      // The list of the plans answers with the plans themselves, so the
      // client reads `plans` and not the plan.
      await fulfillJson(route, 200, { plans: model.plan ? [model.plan] : [] });
    },
  );
}

/**
 * A small photo the browser accepts.
 */
const PHOTO = Buffer.from(
  "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==",
  "base64",
);

test.describe("nutrition flow", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test.beforeEach(async ({ page }) => {
    await mockNutrition(page);
  });

  test("shows the progress of the day", async ({ page }) => {
    await page.goto("/plan/nutrition");

    await expect(page.getByTestId("nutrition-calorie-headline")).toContainText(
      "1.840",
    );
    await expect(page.getByTestId("nutrition-macro-rows")).toContainText(
      "Protein",
    );
    await expect(page.getByTestId("nutrition-scan-cta")).toBeVisible();
  });

  test("asks for a photo before analysing anything", async ({ page }) => {
    await page.goto("/plan/nutrition/scan");

    await expect(page.getByTestId("nutrition-photo-picker")).toBeVisible();
    await expect(page.getByTestId("nutrition-analyze")).toBeDisabled();
  });

  test("confirms a scanned meal before it is logged", async ({ page }) => {
    await page.goto("/plan/nutrition/scan");

    await page.getByTestId("nutrition-photo-input").setInputFiles({
      name: "meal.jpg",
      mimeType: "image/jpeg",
      buffer: PHOTO,
    });
    await page.getByTestId("nutrition-analyze").click();

    await expect(
      page.getByTestId("nutrition-candidate-candidate-1"),
    ).toContainText("Cơm trắng");
    await expect(page.getByTestId("nutrition-scan-estimate")).toContainText(
      "234 kcal",
    );

    await page.getByTestId("nutrition-confirm").click();

    await expect(page).toHaveURL(/\/nutrition$/);
    await expect(page.getByTestId("nutrition-meal-row")).toContainText(
      "Cơm trắng",
    );
  });

  test("explains why a recommendation fits", async ({ page }) => {
    await page.goto("/plan/nutrition/recommendations");

    await expect(
      page.getByTestId("nutrition-recommendation-meal-com-ga-xe"),
    ).toContainText("Cơm gà xe");
    await expect(
      page.getByTestId("nutrition-recommendation-reason").first(),
    ).toContainText("Giàu đạm");
  });

  test("builds a meal plan", async ({ page }) => {
    await page.goto("/plan/nutrition/meal-plan");

    await page.getByTestId("nutrition-plan-build").click();

    await expect(page.getByTestId("nutrition-plan")).toContainText(
      "Bánh mì ốp la",
    );
  });

  test("can be operated with the keyboard alone", async ({ page }) => {
    await page.goto("/plan/nutrition/recommendations");

    await page.getByTestId("nutrition-recommendation-slot-dinner").focus();
    await page.keyboard.press("Enter");

    await expect(
      page.getByTestId("nutrition-recommendation-slot-dinner"),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
