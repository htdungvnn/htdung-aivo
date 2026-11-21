import type { Page, Route } from "@playwright/test";
import { expect, test } from "@playwright/test";

/**
 * The sign-in journey of the web app.
 *
 * The API is not running during the end-to-end suite, so the authentication
 * requests are intercepted. The tests therefore verify the journey of the
 * client: where a visitor lands after a sign-in and where a visitor who has
 * to onboard is sent.
 */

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
 * Intercept the session endpoint.
 */
async function mockSession(page: Page, signedIn: boolean) {
  await page.route(
    (url) => isApi(url) && url.pathname === "/auth/session",
    async (route: Route) => {
      if (!signedIn) {
        await fulfillJson(route, 401, {
          error: { code: "SESSION_INVALID", message: "Not signed in." },
        });

        return;
      }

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
 */
async function mockOnboarding(
  page: Page,
  overrides: Record<string, unknown> = {},
) {
  await page.route(
    (url) => isApi(url) && url.pathname === "/onboarding",
    async (route: Route) => {
      await fulfillJson(route, 200, {
        status: "COMPLETED",
        currentStep: "REVIEW",
        profile: { primaryGoal: "LOSE_FAT", units: "METRIC" },
        dismissed: false,
        completedAt: "2026-01-01T00:00:00.000Z",
        ...overrides,
      });
    },
  );
}

/**
 * Intercept the dashboard endpoint.
 */
async function mockDashboard(page: Page) {
  await page.route(
    (url) => isApi(url) && url.pathname.startsWith("/dashboard"),
    async (route: Route) => {
      await fulfillJson(route, 200, {
        date: "2026-11-14",
        period: "30d",
        from: "2026-10-16",
        to: "2026-11-14",
        state: "partial",
        widgets: {},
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
            macros: [],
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
          availableMetrics: ["weight"],
          currentValue: 76,
          // The card of the body reads the weight and the body mass index at
          // the same time, so the mock carries both.
          values: { weight: 76, bmi: 24.3 },
          unit: "kg",
          change: -1,
          changePercent: -1.3,
          trend: "down",
          series: {
            id: "body.weight",
            labelKey: "engineCopy.series.body.weight",
            unit: "kg",
            points: [],
          },
          movingAverageSeries: {
            id: "body.weight_ma7",
            labelKey: "engineCopy.series.body.weight_ma7",
            unit: "kg",
            points: [],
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
            unit: "",
            points: [],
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
            unit: "",
            points: [],
          },
          durationSeries: {
            id: "empty",
            labelKey: "engineCopy.series.workout.duration",
            unit: "",
            points: [],
          },
          confidence: "medium",
        },
        nutrition: {
          consumedCalories: 1800,
          calorieTarget: 2200,
          remainingCalories: 400,
          macros: [],
          caloriesSeries: {
            id: "nutrition.calories",
            labelKey: "engineCopy.series.nutrition.calories",
            unit: "kcal",
            points: [],
          },
          proteinSeries: {
            id: "empty",
            labelKey: "engineCopy.series.nutrition.protein",
            unit: "",
            points: [],
          },
          calorieAdherence: 0.5,
          proteinAdherence: 0.5,
          trackedDays: 12,
          expectedDays: 30,
          confidence: "medium",
        },
        brief: [],
        insights: [],
        recommendations: [],
        score: { score: 72, components: [], state: "ready" },
        recoveryState: "ready",
        updatedAt: "2026-11-14T03:00:00.000Z",
      });
    },
  );
}

test.describe("the sign-in journey", () => {
  test("sends a visitor who just signed in with a provider to the dashboard", async ({
    page,
  }) => {
    await mockSession(page, true);
    await mockOnboarding(page);
    await mockDashboard(page);

    // The API sends the visitor back to the origin of the web app after a
    // provider sign-in and marks the destination.
    await page.goto("/?isNewUser=true");

    await expect(page).toHaveURL(/\/home/);
    await expect(page.getByTestId("dashboard-today")).toBeVisible();
  });

  test("keeps an ordinary visit of the landing page on the landing page", async ({
    page,
  }) => {
    await mockSession(page, true);
    await mockOnboarding(page);
    await mockDashboard(page);

    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  test("sends a signed-out visitor to the sign-in screen", async ({ page }) => {
    await mockSession(page, false);

    await page.goto("/home");

    await expect(page).toHaveURL(/\/login/);
  });

  test("sends a new user into the onboarding", async ({ page }) => {
    await mockSession(page, true);
    await mockOnboarding(page, {
      status: "NOT_STARTED",
      completedAt: null,
    });
    await mockDashboard(page);

    await page.goto("/home");

    await expect(page).toHaveURL(/\/onboarding/);
  });

  test("keeps a user who dismissed the onboarding on the dashboard", async ({
    page,
  }) => {
    await mockSession(page, true);
    await mockOnboarding(page, {
      status: "IN_PROGRESS",
      dismissed: true,
      completedAt: null,
    });
    await mockDashboard(page);

    await page.goto("/home");

    await expect(page.getByTestId("dashboard-today")).toBeVisible();
    await expect(page).toHaveURL(/\/home/);
  });
});
