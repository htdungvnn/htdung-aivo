import type { Page, Route } from "@playwright/test";
import { expect, test } from "@playwright/test";

/**
 * The dashboard.
 *
 * The API is not running during the end-to-end suite, so the dashboard
 * requests are intercepted and answered with a small in-memory dashboard. The
 * tests therefore verify the screen itself: the cards of the day, the brief,
 * the recommendations and the empty states.
 */

const emptySeries = { id: "empty", labelKey: "engineCopy.series.workout.duration", unit: "", points: [] };

/**
 * The dashboard of a user who trains and eats well.
 */
const dashboard = {
  date: "2026-11-14",
  period: "30d",
  from: "2026-10-16",
  to: "2026-11-14",
  state: "partial",
  widgets: {
    brief: "ready",
    activity: "empty",
    calories: "ready",
    workout: "empty",
    nutrition: "ready",
    goal: "ready",
    body: "ready",
    insights: "ready",
    recommendations: "ready",
    score: "ready",
  },
  today: {
    activity: {
      state: "empty",
      steps: null,
      stepGoal: 8000,
      stepsTracked: false,
      progress: null,
      comparison: null,
    },
    calories: {
      state: "ready",
      consumedCalories: 1800,
      calorieTarget: 2200,
      remainingCalories: 400,
      progress: 0.82,
      comparison: null,
    },
    workout: {
      state: "empty",
      minutes: null,
      sessions: 0,
      plannedSessions: 4,
      progress: null,
      comparison: null,
    },
    nutrition: {
      state: "ready",
      progress: 0.6,
      macros: [
        { id: "protein", consumed: 60, target: 120, progress: 0.5 },
        { id: "carbohydrates", consumed: 200, target: 250, progress: 0.8 },
        { id: "fat", consumed: 50, target: 70, progress: 0.71 },
      ],
    },
  },
  goal: {
    type: "weight_loss",
    progressPercent: 0.4,
    startWeightKg: 80,
    currentWeightKg: 76,
    targetWeightKg: 70,
    confidence: "medium",
  },
  body: {
    metric: "weight",
    availableMetrics: ["weight", "bmi"],
    currentValue: 76,
    // The card of the body reads the weight and the body mass index at the
    // same time, so the mock carries both.
    values: { weight: 76, bmi: 24.3 },
    unit: "kg",
    change: -1,
    changePercent: -1.3,
    trend: "down",
    series: {
      id: "body.weight",
      labelKey: "engineCopy.series.body.weight",
      unit: "kg",
      points: [
        { timestamp: "2026-11-12", value: 76.5 },
        { timestamp: "2026-11-13", value: 76 },
      ],
    },
    movingAverageSeries: {
      id: "body.weight_ma7",
      labelKey: "engineCopy.series.body.weight_ma7",
      unit: "kg",
      points: [
        { timestamp: "2026-11-12", value: 76.75 },
        { timestamp: "2026-11-13", value: 76.5 },
      ],
    },
    sampleCount: 24,
    dataCompleteness: 0.8,
    confidence: "high",
  },
  activity: {
    stepGoal: 8000,
    stepsToday: null,
    stepsTracked: false,
    sessionsSeries: {
      id: "activity.sessions",
      labelKey: "engineCopy.series.workout.sessions",
      unit: "buổi",
      points: [
        { timestamp: "2026-11-12", value: 1 },
        { timestamp: "2026-11-13", value: 0 },
      ],
    },
    sessionsToday: 0,
    previousSessions: 2,
    sessionsTrend: "stable",
  },
  workout: {
    sessionsThisWeek: 3,
    minutesThisWeek: 150,
    plannedSessionsThisWeek: 4,
    completionRate: 0.75,
    previousSessionsThisWeek: 2,
    goalMet: false,
    frequencySeries: {
      id: "workout.sessions_week",
      labelKey: "engineCopy.series.workout.sessions_week",
      unit: "buổi",
      points: [{ timestamp: "2026-11-09", value: 3 }],
    },
    durationSeries: emptySeries,
    confidence: "medium",
  },
  nutrition: {
    consumedCalories: 1800,
    calorieTarget: 2200,
    remainingCalories: 400,
    macros: [
      { id: "protein", consumed: 60, target: 120, progress: 0.5 },
      { id: "carbohydrates", consumed: 200, target: 250, progress: 0.8 },
      { id: "fat", consumed: 50, target: 70, progress: 0.71 },
    ],
    caloriesSeries: {
      id: "nutrition.calories",
      labelKey: "engineCopy.series.nutrition.calories",
      unit: "kcal",
      points: [
        { timestamp: "2026-11-12", value: 1800 },
        { timestamp: "2026-11-13", value: 2000 },
      ],
    },
    proteinSeries: emptySeries,
    calorieAdherence: 0.5,
    proteinAdherence: 0.5,
    trackedDays: 12,
    expectedDays: 30,
    confidence: "medium",
  },
  brief: [
    {
      kind: "workout_consistency_up",
      values: { current: 3, previous: 2, unit: "sessions" },
    },
  ],
  insights: [
    {
      id: "insight-1",
      category: "body",
      type: "positive",
      title: { key: "engineCopy.analysis.weight.title" },
      message: {
        key: "engineCopy.analysis.weight.message",
        vars: { change: "1,6" },
      },
      evidence: [{ metric: "weight_change_kg", current: -1.6, unit: "kg" }],
      priority: 10,
      createdAt: "2026-11-14T03:00:00.000Z",
    },
  ],
  recommendations: [
    {
      id: "add-protein",
      kind: "add_protein",
      route: "nutrition",
      values: { current: 60, unit: "g" },
    },
    {
      id: "ask-coach",
      kind: "ask_coach",
      route: "coach",
      values: {},
    },
  ],
  score: {
    score: 72,
    components: [
      { id: "workout", value: 1 },
      { id: "nutrition", value: 0.82 },
      { id: "consistency", value: 0.75 },
    ],
    state: "ready",
  },
  recoveryState: "ready",
  updatedAt: "2026-11-14T03:00:00.000Z",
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
 * Intercept the dashboard endpoint with an in-memory dashboard.
 */
async function mockDashboard(
  page: Page,
  overrides: { dashboard?: unknown; failing?: boolean } = {},
) {
  const body =
    overrides.dashboard === undefined ? dashboard : overrides.dashboard;
  const failing = overrides.failing ?? false;

  await page.route(
    (url) => isApi(url) && url.pathname.startsWith("/dashboard"),
    async (route: Route) => {
      if (failing) {
        await fulfillJson(route, 500, {
          error: { code: "DASHBOARD_INTERNAL_ERROR", message: "Boom." },
        });

        return;
      }

      await fulfillJson(route, 200, body);
    },
  );
}

/**
 * Intercept the session endpoint.
 *
 * The home screen validates the session before it renders, so the session has
 * to answer for the dashboard to be shown at all.
 */
async function mockSession(page: Page) {
  await page.route(
    (url) => isApi(url) && url.pathname === "/auth/session",
    async (route: Route) => {
      await fulfillJson(route, 200, {
        user: {
          id: "user-1",
          email: "hello@example.com",
          displayName: "Hello",
          avatarUrl: null,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        session: {
          id: "session-1",
          expiresAt: "2026-12-01T00:00:00.000Z",
        },
      });
    },
  );
}

/**
 * Intercept the onboarding endpoint.
 *
 * The home screen sends a user whose onboarding is not complete back to the
 * onboarding flow, so the state has to report a completed onboarding.
 */
async function mockOnboarding(page: Page) {
  await page.route(
    (url) => isApi(url) && url.pathname === "/onboarding",
    async (route: Route) => {
      await fulfillJson(route, 200, {
        status: "COMPLETED",
        currentStep: "REVIEW",
        profile: { primaryGoal: "LOSE_FAT", units: "METRIC" },
        dismissed: false,
        completedAt: "2026-01-01T00:00:00.000Z",
      });
    },
  );
}

/**
 * Sign the visitor in and complete the onboarding.
 */
async function signIn(page: Page) {
  await mockSession(page);
  await mockOnboarding(page);
}

test.describe("the dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("shows the cards of the day", async ({ page }) => {
    await mockDashboard(page);

    await page.goto("/app");

    // The day is three rings: the calories, the nutrition and the workout.
    // AIVO has no source of steps, so the day carries no ring of steps.
    await expect(page.getByTestId("dashboard-today")).toContainText("1.800");
    await expect(page.getByTestId("dashboard-ring-calories")).toBeVisible();
    await expect(page.getByTestId("dashboard-ring-nutrition")).toBeVisible();
    await expect(page.getByTestId("dashboard-ring-workout")).toBeVisible();
    await expect(page.getByTestId("dashboard-ring-steps")).toHaveCount(0);
  });

  test("never shows a step count while no source is connected", async ({
    page,
  }) => {
    await mockDashboard(page);

    await page.goto("/app");

    // AIVO has no source of steps, so the day never shows a step count.
    await expect(page.getByTestId("dashboard-steps-note")).toHaveCount(0);
  });

  test("shows the score", async ({ page }) => {
    await mockDashboard(page);

    await page.goto("/app");

    await expect(page.getByTestId("dashboard-score")).toContainText("72");
  });

  test("shows the brief as a sentence", async ({ page }) => {
    await mockDashboard(page);

    await page.goto("/app");

    await expect(page.getByTestId("dashboard-brief-item")).toContainText(
      "Bạn tập 3 buổi trong tuần này",
    );
  });

  test("no longer shows the recommended actions", async ({ page }) => {
    await mockDashboard(page);

    await page.goto("/app");

    // The section of the next actions was removed at the request of the
    // product owner. The API still sends the recommendations.
    await expect(page.getByTestId("dashboard-recommendation")).toHaveCount(0);
  });

  test("shows a missing value instead of a zero", async ({ page }) => {
    await mockDashboard(page, {
      dashboard: {
        ...dashboard,
        // The card of the body and the score ring both read the values of
        // the body, so a missing measurement is a missing value.
        body: {
          ...dashboard.body,
          currentValue: null,
          values: { weight: null, bmi: null },
        },
        score: { ...dashboard.score, score: null },
      },
    });

    await page.goto("/app");

    await expect(page.getByText("Chưa có dữ liệu").first()).toBeVisible();
  });

  test("says when the dashboard could not be loaded", async ({ page }) => {
    await mockDashboard(page, { failing: true });

    await page.goto("/app");

    await expect(
      page.getByRole("heading", { name: "Không tải được bảng điều khiển" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Thử lại" })).toBeVisible();
  });

  test("asks the server for another period", async ({ page }) => {
    await mockDashboard(page);

    const requested: string[] = [];
    await page.route(
      (url) => isApi(url) && url.pathname === "/dashboard",
      async (route: Route) => {
        requested.push(
          new URL(route.request().url()).searchParams.get("period") ?? "",
        );
        await fulfillJson(route, 200, dashboard);
      },
    );

    // The choice of the period shapes the history, so it lives in the
    // history tab.
    await page.goto("/home?view=history");
    await page.getByRole("button", { name: "1 tháng" }).click();

    await expect.poll(() => requested).toContain("30d");
  });
});
