import type { Page, Route } from "@playwright/test";
import { expect, test } from "@playwright/test";

/**
 * The navigation of the app.
 *
 * The API is not running during the end-to-end suite, so the requests of the
 * signed-in area are intercepted and answered with a small in-memory session.
 * The tests therefore verify the navigation itself: the six destinations,
 * the active state, the redirect of the old paths and the return to the
 * screen a visitor was on.
 */

const isApi = (url: URL) => url.port !== "4173" && url.port !== "5173";

const emptySeries = { id: "empty", labelKey: "engineCopy.series.workout.duration", unit: "", points: [] };

/**
 * The dashboard of the home screen.
 *
 * The home screen renders the dashboard, so the dashboard needs the shape the
 * screen expects.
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
 * Sign the visitor in and complete the onboarding.
 */
async function signIn(page: Page) {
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

  await page.route(
    (url) => isApi(url) && url.pathname.startsWith("/dashboard"),
    async (route: Route) => {
      await fulfillJson(route, 200, dashboard);
    },
  );
}

test.describe("the navigation", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("offers the six primary destinations", async ({ page }) => {
    await page.goto("/home");

    const navigation = page.getByRole("navigation", {
      name: "Điều hướng chính",
    });

    await expect(navigation).toBeVisible();

    for (const destination of [
      "Trang chủ",
      "Kế hoạch",
      "Trợ lý AI",
      "Bữa ăn",
      "Tiến độ",
      "Cài đặt",
    ]) {
      await expect(
        navigation.getByText(destination, { exact: true }),
      ).toBeVisible();
    }
  });

  test("marks the active destination", async ({ page }) => {
    await page.goto("/progress");

    await expect(page.getByTestId("nav-progress")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByTestId("nav-home")).not.toHaveAttribute(
      "aria-current",
    );
  });

  test("marks the home destination on the home screen", async ({ page }) => {
    await page.goto("/home");

    await expect(page.getByTestId("nav-home")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("keeps the active destination when a nested screen is open", async ({
    page,
  }) => {
    await page.goto("/plan/nutrition");

    await expect(page.getByTestId("nav-plan")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("marks the destination of a deep link", async ({ page }) => {
    await page.goto("/progress/reports/weekly/report-42");

    await expect(page.getByTestId("nav-progress")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("opens a deep link in the app instead of a missing page", async ({
    page,
  }) => {
    await page.goto("/profile/privacy");

    await expect(page.getByRole("navigation")).toBeVisible();
    await expect(page).not.toHaveURL(/404/);
  });

  test("moves between the destinations", async ({ page }) => {
    await page.goto("/home");

    await page.getByTestId("nav-plan").click();
    await expect(page).toHaveURL(/\/plan$/);

    await page.getByTestId("nav-progress").click();
    await expect(page).toHaveURL(/\/progress$/);
  });

  test("answers the old paths with a redirect", async ({ page }) => {
    await page.goto("/app");
    await expect(page).toHaveURL(/\/home$/);

    await page.goto("/nutrition");
    await expect(page).toHaveURL(/\/plan\/nutrition$/);

    await page.goto("/analysis");
    await expect(page).toHaveURL(/\/progress$/);
  });

  test("answers the addresses of the Mobile app with a redirect", async ({
    page,
  }) => {
    // The Mobile app moved the analysis, the reports and the streak of the
    // Progress into the assistant, and the plan of the meals into the Meals
    // destination. The Web app keeps its six destinations, so the addresses
    // redirect instead of answering with a 404.
    await page.goto("/coach/analysis");
    await expect(page).toHaveURL(/\/progress\/analysis$/);

    await page.goto("/coach/analysis/body");
    await expect(page).toHaveURL(/\/progress\/analysis\/body$/);

    await page.goto("/coach/reports");
    await expect(page).toHaveURL(/\/progress\/reports\/weekly$/);

    await page.goto("/coach/reports/preferences");
    await expect(page).toHaveURL(/\/progress\/reports\/preferences$/);

    await page.goto("/coach/streak");
    await expect(page).toHaveURL(/\/progress\/streak$/);

    await page.goto("/meals/plan");
    await expect(page).toHaveURL(/\/plan\/nutrition\/meal-plan$/);

    await page.goto("/profile/notifications/report");
    await expect(page).toHaveURL(/\/progress\/reports\/preferences$/);
  });

  test("answers every address of the shared tree", async ({ page }) => {
    // A route of the tree that the Web app does not answer is a 404 for a
    // user who follows a link of the Mobile app, of an email or of a shared
    // address.
    for (const path of [
      "/plan/workout/history",
      "/plan/nutrition",
      "/coach/chat",
      "/progress/analysis",
      "/profile/notifications",
      "/profile/support",
      "/profile/referral",
      "/user-info",
    ]) {
      const response = await page.goto(path);

      expect(response?.status(), path).not.toBe(404);
      await expect(
        page.getByRole("navigation", { name: "Điều hướng chính" }),
      ).toBeVisible();
    }
  });

  test("opens the meal plan on its own path", async ({ page }) => {
    // The meal plan is reached from the Meals destination. A redirect from
    // this path back to the Meals destination would trap the user in a loop,
    // so the path answers with the plan itself.
    await page.goto("/plan/nutrition/meal-plan");

    await expect(page).toHaveURL(/\/plan\/nutrition\/meal-plan$/);
    await expect(page.getByTestId("nutrition-plan-build")).toBeVisible();
  });

  test("sends a signed-out visitor to the sign-in screen", async ({ page }) => {
    await page.unroute(
      (url) => isApi(url) && url.pathname === "/auth/session",
    );

    await page.route(
      (url) => isApi(url) && url.pathname === "/auth/session",
      async (route: Route) => {
        await fulfillJson(route, 401, {
          error: { code: "SESSION_INVALID", message: "Không có phiên." },
        });
      },
    );

    await page.goto("/plan/nutrition/scan");

    await expect(page).toHaveURL(/\/login\?redirect=/);
  });

  test("lets a keyboard user skip the navigation", async ({ page }) => {
    await page.goto("/home");

    // The shell is rendered after the session is validated, so the first tab
    // stop only exists once the navigation is on the page.
    await expect(
      page.getByRole("navigation", { name: "Điều hướng chính" }),
    ).toBeVisible();

    await page.keyboard.press("Tab");

    const skip = page.getByRole("link", { name: "Bỏ qua để tới nội dung" });

    await expect(skip).toBeFocused();
  });
});