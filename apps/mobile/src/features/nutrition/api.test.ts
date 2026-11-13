import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  completePlannedMeal,
  createMeal,
  createMealPlan,
  deleteMeal,
  getHistory,
  getRecommendations,
  getToday,
  listMealPlans,
  NutritionApiError,
  replacePlannedMeal,
  scanFood,
} from "./api";

const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("nutrition api client", () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn() as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("reads the day with the bearer credential", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        date: "2026-11-12",
        consumed: {
          calories: 0,
          protein: 0,
          carbohydrates: 0,
          fat: 0,
          fiber: 0,
        },
        target: null,
        remaining: null,
      }),
    );

    const today = await getToday("session-token");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/nutrition/today");
    expect(init.headers.authorization).toBe("Bearer session-token");
    expect(today.date).toBe("2026-11-12");
  });

  it("reads the history of a date range", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ meals: [] }),
    );

    await getHistory("session-token", "2026-11-12", "2026-11-18");

    const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toContain("from=2026-11-12");
    expect(url).toContain("to=2026-11-18");
  });

  it("sends the photo as a multipart body", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        id: "scan-1",
        status: "NEEDS_CONFIRMATION",
        candidates: [],
      }),
    );

    await scanFood(
      "session-token",
      new Blob([new Uint8Array([1, 2, 3])]),
      "LUNCH",
    );

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
    expect(init.headers.authorization).toBe("Bearer session-token");
  });

  it("logs a meal", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ id: "meal-1" }, 201),
    );

    await createMeal("session-token", {
      type: "LUNCH",
      foods: [
        {
          foodId: "rice-white-cooked",
          name: "Cơm trắng",
          amount: { value: 180, unit: "GRAM" },
          grams: 180,
        },
      ],
    });

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/nutrition/meals");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body).type).toBe("LUNCH");
    // The id of the curated food travels with the confirmation, so the server
    // takes the nutrition from the curated library and not from the client.
    expect(JSON.parse(init.body).foods[0].foodId).toBe("rice-white-cooked");
  });

  it("asks for the recommendations", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        remaining: {},
        recommendations: [],
        infeasible: false,
        notice: null,
      }),
    );

    await getRecommendations("session-token", {
      mealType: "DINNER",
      budgetAmount: 50000,
    });

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(JSON.parse(init.body)).toEqual({
      mealType: "DINNER",
      budgetAmount: 50000,
    });
  });

  it("creates a meal plan", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ id: "plan-1" }, 201),
    );

    await createMealPlan("session-token", { period: "WEEK", meals: ["LUNCH"] });

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/nutrition/meal-plans");
    expect(JSON.parse(init.body)).toEqual({ period: "WEEK", meals: ["LUNCH"] });
  });

  it("lists the meal plans", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ plans: [] }),
    );

    const plans = await listMealPlans("session-token");

    expect(plans).toEqual([]);
  });

  it("replaces a planned meal", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ id: "plan-1" }),
    );

    await replacePlannedMeal(
      "session-token",
      "plan-1",
      "meal-1",
      "TOO_EXPENSIVE",
    );

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/nutrition/meal-plans/plan-1/meals/meal-1/replace");
    expect(JSON.parse(init.body)).toEqual({ reason: "TOO_EXPENSIVE" });
  });

  it("marks a planned meal as eaten", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ id: "plan-1" }),
    );

    await completePlannedMeal("session-token", "plan-1", "meal-1");

    const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toContain("/nutrition/meal-plans/plan-1/meals/meal-1/complete");
  });

  it("deletes a meal", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    await deleteMeal("session-token", "meal-1");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/nutrition/meals/meal-1");
    expect(init.method).toBe("DELETE");
  });

  it("maps a failure onto a typed error", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        { error: { code: "NUTRITION_NO_TARGET", message: "No target yet." } },
        409,
      ),
    );

    const failure = await getToday("session-token").catch(
      (error: unknown) => error,
    );

    expect(failure).toBeInstanceOf(NutritionApiError);
    expect((failure as NutritionApiError).code).toBe("NUTRITION_NO_TARGET");
  });

  it("never leaks an internal error to the client", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response("<html>boom</html>", { status: 500 }),
    );

    const failure = await getToday("session-token").catch(
      (error: unknown) => error,
    );

    expect((failure as NutritionApiError).code).toBe(
      "NUTRITION_INTERNAL_ERROR",
    );
    expect((failure as NutritionApiError).message).not.toContain("boom");
  });
});
