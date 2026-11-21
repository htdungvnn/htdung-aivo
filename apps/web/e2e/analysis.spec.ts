import type { Page, Route } from "@playwright/test";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

/**
 * The analysis dashboard.
 *
 * The API is not running during the end-to-end suite, so the analysis
 * requests are intercepted and answered with a small in-memory overview. The
 * tests therefore verify the dashboard itself: the metrics, the charts, the
 * goal and the insights.
 */

const emptySeries = { id: "empty", labelKey: "engineCopy.series.body.weight", unit: "", points: [] };

/**
 * An overview of a user who has trained for a month.
 */
const overview = {
  period: "30d",
  from: "2026-10-15",
  to: "2026-11-13",
  body: {
    currentWeightKg: 69.4,
    startingWeightKg: 71,
    targetWeightKg: 68,
    weightChangeKg: -1.6,
    weightChangePercent: -2.25,
    bmi: 22.1,
    weightMovingAverageKg: 69.6,
    weightTrend: {
      direction: "down",
      absoluteChange: -1.6,
      percentageChange: -2.25,
      sampleCount: 24,
      confidence: "high",
    },
    weightSeries: {
      id: "weight",
      labelKey: "engineCopy.series.body.weight",
      unit: "kg",
      points: [
        { timestamp: "2026-10-15", value: 71 },
        { timestamp: "2026-10-16", value: 70.8 },
        { timestamp: "2026-10-17", value: null },
        { timestamp: "2026-10-18", value: 70.2 },
      ],
    },
    weightMovingAverageSeries: {
      id: "weight_ma",
      labelKey: "engineCopy.series.body.weight_ma7",
      unit: "kg",
      points: [
        { timestamp: "2026-10-15", value: 70.9 },
        { timestamp: "2026-10-16", value: 70.8 },
        { timestamp: "2026-10-17", value: 70.7 },
        { timestamp: "2026-10-18", value: 70.6 },
      ],
    },
    dataCompleteness: 0.8,
    sampleCount: 24,
    confidence: "high",
  },
  goal: {
    type: "weight_loss",
    progressPercent: 0.53,
    startWeightKg: 71,
    targetWeightKg: 68,
    currentWeightKg: 69.4,
    confidence: "high",
  },
  nutrition: {
    averageCalories: 1850,
    targetCalories: 2000,
    averageProteinGrams: 96,
    targetProteinGrams: 120,
    averageCarbohydrateGrams: 210,
    averageFatGrams: 58,
    calorieAdherence: 0.6,
    proteinAdherence: 0.75,
    trackedDays: 12,
    expectedDays: 30,
    caloriesSeries: {
      id: "calories",
      labelKey: "engineCopy.series.nutrition.calories",
      unit: "kcal",
      points: [
        { timestamp: "2026-10-15", value: 1900 },
        { timestamp: "2026-10-16", value: 1800 },
      ],
    },
    proteinSeries: {
      id: "protein",
      labelKey: "engineCopy.series.nutrition.protein",
      unit: "g",
      points: [
        { timestamp: "2026-10-15", value: 100 },
        { timestamp: "2026-10-16", value: 92 },
      ],
    },
    macroSeries: [],
    confidence: "medium",
  },
  workout: {
    completedSessions: 12,
    plannedSessions: 16,
    completionRate: 0.75,
    durationMinutes: 240,
    averageDurationMinutes: 20,
    sessionLoad: 430,
    weeklyFrequencySeries: {
      id: "frequency",
      labelKey: "engineCopy.series.workout.sessions",
      unit: "buổi",
      points: [
        { timestamp: "2026-10-19", value: 3 },
        { timestamp: "2026-10-26", value: 4 },
      ],
    },
    loadSeries: emptySeries,
    muscleLoad: [],
    previousCompletedSessions: 10,
    frequencyTrend: {
      direction: "up",
      absoluteChange: 2,
      percentageChange: 20,
      sampleCount: 12,
      confidence: "medium",
    },
    confidence: "medium",
  },
  movement: {
    quality: 82,
    validRepRate: 0.9,
    detectedReps: 120,
    validReps: 108,
    qualityTrend: {
      direction: "up",
      absoluteChange: 4,
      percentageChange: 5,
      sampleCount: 12,
      confidence: "medium",
    },
    qualitySeries: emptySeries,
    formIssues: [],
    formIssueTrends: [],
    confidence: "medium",
  },
  recovery: {
    state: "mostly_ready",
    muscles: [
      {
        muscleGroup: "quadriceps",
        state: "ready",
        recentLoad: 120,
        hoursSinceLastLoad: 48,
        confidence: "medium",
      },
    ],
    timeline: [{ date: "2026-11-13", state: "mostly_ready" }],
    missingInputs: [],
    confidence: "medium",
  },
  insights: [
    {
      id: "insight-1",
      category: "body",
      type: "positive",
      // The title and the message are copy descriptors: the engine decides
      // which sentence applies, and the client writes the words of its locale.
      title: { key: "engineCopy.analysis.weight.title" },
      message: { key: "engineCopy.analysis.weight.message", vars: { change: "1,6" } },
      evidence: [{ metric: "weight_change_kg", current: -1.6, unit: "kg" }],
      priority: 10,
      createdAt: "2026-11-13T03:00:00.000Z",
    },
  ],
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
 * Intercept the analysis endpoints with an in-memory overview.
 */
async function mockAnalysis(
  page: Page,
  overrides: {
    overview?: unknown;
    failing?: boolean;
  } = {},
) {
  const body = overrides.overview === undefined ? overview : overrides.overview;
  const failing = overrides.failing ?? false;

  await page.route(
    (url) => isApi(url) && url.pathname.startsWith("/analysis"),
    async (route: Route) => {
      if (failing) {
        await fulfillJson(route, 500, {
          error: { code: "ANALYSIS_INTERNAL_ERROR", message: "Boom." },
        });

        return;
      }

      await fulfillJson(route, 200, body);
    },
  );
}

test.describe("the analysis dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("shows the metrics of the body", async ({ page }) => {
    await mockAnalysis(page);

    await page.goto("/progress");

    await expect(page.getByTestId("analysis-body")).toContainText("69,4 kg");
    await expect(page.getByTestId("analysis-body")).toContainText("-1,6 kg");
    await expect(page.getByTestId("analysis-body")).toContainText("22,1");
  });

  test("draws the chart of the weight", async ({ page }) => {
    await mockAnalysis(page);

    await page.goto("/progress");

    await expect(page.getByTestId("analysis-body").locator("svg")).toBeVisible();
  });

  test("shows the progress of the goal", async ({ page }) => {
    await mockAnalysis(page);

    await page.goto("/progress");

    await expect(page.getByTestId("analysis-goal")).toContainText("53%");
    await expect(page.getByTestId("analysis-goal")).toContainText("Giảm cân");
  });

  test("shows the nutrition, the workout and the recovery", async ({ page }) => {
    await mockAnalysis(page);

    await page.goto("/progress");

    await expect(page.getByTestId("analysis-nutrition")).toContainText(
      "1.850 kcal",
    );
    await expect(page.getByTestId("analysis-workout")).toContainText("12");
    await expect(page.getByTestId("analysis-recovery")).toContainText("Khá ổn");
  });

  test("shows the insights", async ({ page }) => {
    await mockAnalysis(page);

    await page.goto("/progress");

    await expect(page.getByTestId("analysis-insight")).toContainText(
      "Cân nặng của bạn đang giảm",
    );
  });

  test("says when there is nothing to show", async ({ page }) => {
    await mockAnalysis(page, {
      overview: {
        ...overview,
        body: { ...overview.body, weightSeries: emptySeries },
        insights: [],
      },
    });

    await page.goto("/progress");

    await expect(page.getByTestId("analysis-chart-empty")).toBeVisible();
    await expect(
      page.getByText("Chưa có nhận xét nào. Hãy ghi nhận cân nặng, bữa ăn và buổi tập để bắt đầu."),
    ).toBeVisible();
  });

  test("says when the analysis could not be loaded", async ({ page }) => {
    await mockAnalysis(page, { failing: true });

    await page.goto("/progress");

    await expect(
      page.getByRole("heading", { name: "Không tải được dữ liệu phân tích" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Thử lại" })).toBeVisible();
  });

  test("asks the server for another period", async ({ page }) => {
    await mockAnalysis(page);

    const requested: string[] = [];
    await page.route(
      (url) => isApi(url) && url.pathname === "/analysis/overview",
      async (route: Route) => {
        requested.push(new URL(route.request().url()).searchParams.get("period") ?? "");
        await fulfillJson(route, 200, overview);
      },
    );

    await page.goto("/progress");
    await page.getByRole("button", { name: "1 tuần" }).click();

    await expect.poll(() => requested).toContain("7d");
  });
});
