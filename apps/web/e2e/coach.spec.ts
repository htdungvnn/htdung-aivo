import type { Page, Route } from "@playwright/test";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

/**
 * The Coach workspace.
 *
 * The API is not running during the end-to-end suite, so the coach requests
 * are intercepted and answered with a small in-memory model. The tests
 * therefore verify the workspace itself: the state of the body, the
 * suggestions, the guide of the camera and the log of the sessions.
 */

const bodyState = {
  calculatedAt: "2026-11-13T03:00:00.000Z",
  readinessScore: 88,
  fatigueScore: 12,
  recoveryScore: 88,
  movementQualityScore: 82,
  readiness: "READY",
  message: { key: "engineCopy.bodyState.ready" },
  factors: ["recent_session_load"],
  muscleGroups: [
    {
      muscleGroup: "quadriceps",
      load: 120,
      hoursSinceLastSession: 48,
      readiness: 80,
    },
  ],
  nutrition: { remainingCalories: 300, remainingProteinGrams: 98 },
  confidence: 0.8,
  missingInputs: [],
};

const session = {
  id: "session-1",
  userId: "user-1",
  sessionId: "session-1",
  startedAt: "2026-11-13T02:00:00.000Z",
  completedAt: "2026-11-13T02:30:00.000Z",
  durationSeconds: 1800,
  perceivedExertion: 7,
  processingMode: "offline_mediapipe",
  devicePlatform: "ios",
  exercises: [],
  summary: {
    totalReps: 34,
    validReps: 31,
    durationSeconds: 1800,
    completionRate: 0.91,
    exerciseCount: 1,
  },
  createdAt: "2026-11-13T02:31:00.000Z",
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
 * Intercept the coach endpoints with an in-memory model.
 */
async function mockCoach(
  page: Page,
  overrides: {
    bodyState?: unknown;
    sessions?: unknown[];
    recommendations?: unknown[];
    aiUnavailable?: boolean;
  } = {},
) {
  const state =
    overrides.bodyState === undefined ? bodyState : overrides.bodyState;
  const sessions = overrides.sessions ?? [session];
  const recommendations = overrides.recommendations ?? [
    {
      id: "rec-1",
      type: "EXERCISE",
      // The title and the reason are copy descriptors: the engine decides which
      // sentence applies, and the client writes the words of its locale.
      title: { key: "coach.exercise.SQUAT.name" },
      reason: { key: "engineCopy.coach.reason.balance" },
      payload: { exerciseId: "SQUAT", intensity: 2, durationMinutes: 12 },
      createdAt: "2026-11-13T03:00:00.000Z",
    },
  ];
  const aiUnavailable = overrides.aiUnavailable ?? false;

  await page.route(
    (url) => isApi(url) && url.pathname === "/coach/body-state",
    async (route: Route) => {
      await fulfillJson(route, 200, { bodyState: state });
    },
  );

  await page.route(
    (url) => isApi(url) && url.pathname === "/coach/workout-sessions",
    async (route: Route) => {
      await fulfillJson(route, 200, { sessions });
    },
  );

  await page.route(
    (url) => isApi(url) && url.pathname === "/coach/recommendations",
    async (route: Route) => {
      await fulfillJson(route, 200, {
        recommendations,
        aiUnavailable,
      });
    },
  );
}

test.describe("the coach workspace", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("shows the state of the body", async ({ page }) => {
    await mockCoach(page);

    await page.goto("/coach");

    await expect(page.getByTestId("coach-readiness")).toContainText("Sẵn sàng");
    await expect(page.getByTestId("coach-metrics")).toContainText("88");
    await expect(page.getByTestId("coach-metrics")).toContainText("82");
  });

  test("explains the state of the body in the language of the reader", async ({
    page,
  }) => {
    await mockCoach(page);

    await page.goto("/coach");

    // The message of the body state is a copy descriptor: the client writes
    // the words in the language of the reader.
    await expect(page.getByTestId("coach-body-state")).toContainText(
      "Cơ thể bạn đang sẵn sàng",
    );
  });

  test("explains every recommendation", async ({ page }) => {
    await mockCoach(page);

    await page.goto("/coach");

    await expect(page.getByTestId("coach-overview")).toContainText("Squat");
    await expect(page.getByTestId("coach-overview")).toContainText(
      "Bài này bổ sung cho nhóm cơ bạn vừa tập",
    );
  });

  test("shows the recent sessions", async ({ page }) => {
    await mockCoach(page);

    await page.goto("/coach");

    await expect(page.getByTestId("coach-session-row")).toContainText(
      "34 reps · 31 đạt chuẩn",
    );
  });

  test("says when there is nothing yet", async ({ page }) => {
    await mockCoach(page, {
      bodyState: null,
      sessions: [],
      recommendations: [],
    });

    await page.goto("/coach");

    await expect(page.getByTestId("coach-body-state")).toContainText(
      "Hoàn thành một buổi tập",
    );
    await expect(page.getByText("Bạn chưa có buổi tập nào.")).toBeVisible();
  });

  test("says when the AI could not answer", async ({ page }) => {
    await mockCoach(page, { aiUnavailable: true });

    await page.goto("/coach");

    await expect(page.getByText("Trợ lý AI đang bận.")).toBeVisible();
  });

  test("shows the guide of the camera", async ({ page }) => {
    await mockCoach(page);

    await page.goto("/coach/guide");

    await expect(page.getByTestId("coach-guide")).toBeVisible();
    await expect(page.getByTestId("coach-guide-preferred-view")).toContainText(
      "Bên trái",
    );
  });

  test("shows the log of the sessions", async ({ page }) => {
    await mockCoach(page);

    await page.goto("/coach/history");

    await expect(page.getByTestId("coach-history")).toBeVisible();
    await expect(
      page.getByTestId("coach-session-row-session-1"),
    ).toContainText("34 reps · 31 đạt chuẩn");
  });

  test("moves between the three views of the workspace", async ({ page }) => {
    await mockCoach(page);

    await page.goto("/coach");

    await page.getByTestId("coach-tab-guide").click();
    await expect(page).toHaveURL(/\/coach\/guide$/);

    await page.getByTestId("coach-tab-history").click();
    await expect(page).toHaveURL(/\/coach\/history$/);

    await page.getByTestId("coach-tab-overview").click();
    await expect(page).toHaveURL(/\/coach$/);
  });
});
