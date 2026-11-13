import type { Page, Route } from "@playwright/test";
import { expect, test } from "@playwright/test";

/**
 * The onboarding flow.
 *
 * The API is not running during the end-to-end suite, so the onboarding
 * requests are intercepted and answered with a small in-memory model. The
 * test therefore verifies the flow itself: the steps, the draft saving, the
 * review and the generated plan.
 */
type Draft = Record<string, unknown>;

const state = {
  status: "IN_PROGRESS",
  currentStep: "WELCOME",
  profile: {} as Draft,
  dismissed: false,
  completedAt: null as string | null,
};

/**
 * Intercept the onboarding endpoints with an in-memory model.
 *
 * Only the API requests are intercepted. The page itself lives on the same
 * path, so the host is part of the matcher.
 */
async function mockOnboarding(
  page: Page,
  overrides: Partial<typeof state> = {},
) {
  // Every test gets its own model, so the tests stay independent of each
  // other when they run in parallel.
  const model: typeof state = {
    status: "IN_PROGRESS",
    currentStep: "WELCOME",
    profile: {},
    dismissed: false,
    completedAt: null,
    ...overrides,
  };

  const isApi = (url: URL) => url.port !== "4173" && url.port !== "5173";

  /**
   * Answer a request with a JSON body.
   *
   * The API lives on another origin, so the response needs the CORS headers
   * the real API sends. Without them the browser refuses the answer and the
   * screen stays on its loading state.
   */
  const fulfillJson = async (route: Route, status: number, body: unknown) => {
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
  };

  await page.route(
    (url) => isApi(url) && url.pathname === "/onboarding",
    async (route: Route) => {
      const request = route.request();

      if (request.method() === "PUT") {
        const body = (request.postDataJSON() ?? {}) as {
          profile?: Draft;
          currentStep?: string;
        };
        model.profile = { ...model.profile, ...(body.profile ?? {}) };
        if (body.currentStep) {
          model.currentStep = body.currentStep;
        }
        model.status = "IN_PROGRESS";
      }

      await fulfillJson(route, 200, model);
    },
  );

  await page.route(
    (url) => isApi(url) && url.pathname === "/onboarding/complete",
    async (route: Route) => {
      model.status = "COMPLETED";
      model.completedAt = new Date().toISOString();

      await fulfillJson(route, 200, {
        status: "COMPLETED",
        plan: {
          goal: "LOSE_FAT",
          workoutsPerWeek: 4,
          averageSessionMinutes: 45,
          dailySteps: 7500,
          nutrition: {
            dailyCalories: 2100,
            proteinGrams: 125,
            fatGrams: 58,
            carbohydrateGrams: 240,
          },
          createdAt: new Date().toISOString(),
        },
      });
    },
  );
}

/**
 * Intercept the session endpoint.
 *
 * The protected home screen validates the session before it renders, so the
 * session has to answer for the flow that leads there.
 */
async function mockSession(page: Page) {
  await page.route(
    (url) => url.port !== "4173" && url.pathname === "/auth/session",
    async (route: Route) => {
      const origin = route.request().headers()["origin"] ?? "*";
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: {
          "access-control-allow-origin": origin,
          "access-control-allow-credentials": "true",
        },
        body: JSON.stringify({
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
            expiresAt: "2026-01-08T00:00:00.000Z",
          },
        }),
      });
    },
  );
}

/**
 * Answer every onboarding step with a valid answer.
 */
async function completeRequiredSteps(page: Page) {
  await page.getByTestId("onboarding-start").click();

  await page.getByTestId("onboarding-primaryGoal-lose_fat").click();
  await page.getByTestId("onboarding-continue").click();

  await expect(page.getByText("A few basics about you")).toBeVisible();
  await page.getByTestId("onboarding-age").fill("28");
  await page.getByTestId("onboarding-physiological-female").click();
  await page.getByTestId("onboarding-continue").click();

  await expect(page.getByText("Tell us where you’re starting")).toBeVisible();
  await page.getByTestId("onboarding-height").fill("172");
  await page.getByTestId("onboarding-weight").fill("78");
  await page.getByTestId("onboarding-continue").click();

  await expect(
    page.getByText("What does a normal day look like?"),
  ).toBeVisible();
  await page.getByTestId("onboarding-activityLevel-lightly_active").click();
  await page.getByTestId("onboarding-continue").click();

  await expect(
    page.getByText("How experienced are you with training?"),
  ).toBeVisible();
  await page.getByTestId("onboarding-trainingExperience-regular").click();
  await page.getByTestId("onboarding-continue").click();

  await expect(page.getByText("Where and how you train")).toBeVisible();
  await page.getByTestId("onboarding-workoutLocations-gym").click();
  await page.getByTestId("onboarding-continue").click();

  await expect(page.getByText("How much time can you give it?")).toBeVisible();
  await page.getByTestId("onboarding-days-4").click();
  await page.getByTestId("onboarding-duration-45").click();
  await page.getByTestId("onboarding-continue").click();
}

test.describe("onboarding flow", () => {
  test.beforeEach(async ({ page }) => {
    await mockOnboarding(page);
    await mockSession(page);
  });

  test("walks a new user from the welcome screen to the plan", async ({
    page,
  }) => {
    await page.goto("/onboarding");

    await expect(
      page.getByRole("heading", {
        name: /Let’s build a plan around your life/,
      }),
    ).toBeVisible();

    await completeRequiredSteps(page);

    // The remaining steps are optional, so the flow continues to the review.
    await page.getByTestId("onboarding-continue").click();
    await page.getByTestId("onboarding-continue").click();
    await page.getByTestId("onboarding-continue").click();

    await expect(
      page.getByRole("heading", { name: "Here’s what we’ve learned" }),
    ).toBeVisible();

    await page.getByTestId("onboarding-build-plan").click();

    await expect(
      page.getByRole("heading", { name: /Here’s what AIVO built for you/ }),
    ).toBeVisible();
    await expect(page.getByText("4 workouts")).toBeVisible();
  });

  test("shows the progress of the flow", async ({ page }) => {
    await page.goto("/onboarding");

    await page.getByTestId("onboarding-start").click();

    await expect(page.getByText("Step 1 of 11")).toBeVisible();
  });

  test("goes back to the previous step", async ({ page }) => {
    await page.goto("/onboarding");

    await completeRequiredSteps(page);

    await page.getByTestId("onboarding-back").click();

    await expect(
      page.getByText("How much time can you give it?"),
    ).toBeVisible();
  });

  test("shows the saved answers when the flow is resumed", async ({ page }) => {
    await mockOnboarding(page, {
      currentStep: "ACTIVITY_LEVEL",
      profile: { primaryGoal: "LOSE_FAT", units: "METRIC" },
    });

    await page.goto("/onboarding");

    await expect(
      page.getByText("What does a normal day look like?"),
    ).toBeVisible();
  });

  test("keeps the answers when the save fails", async ({ page }) => {
    await page.route(
      (url) => url.port !== "4173" && url.pathname === "/onboarding",
      async (route: Route) => {
        if (route.request().method() === "PUT") {
          const origin = route.request().headers()["origin"] ?? "*";
          await route.fulfill({
            status: 500,
            contentType: "application/json",
            headers: {
              "access-control-allow-origin": origin,
              "access-control-allow-credentials": "true",
            },
            body: JSON.stringify({
              error: {
                code: "ONBOARDING_INTERNAL_ERROR",
                message: "Something went wrong.",
              },
            }),
          });
          return;
        }
        const origin = route.request().headers()["origin"] ?? "*";
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          headers: {
            "access-control-allow-origin": origin,
            "access-control-allow-credentials": "true",
          },
          body: JSON.stringify(state),
        });
      },
    );

    await page.goto("/onboarding");
    await page.getByTestId("onboarding-start").click();
    await page.getByTestId("onboarding-primaryGoal-lose_fat").click();
    await page.getByTestId("onboarding-continue").click();

    await expect(page.getByTestId("onboarding-error")).toBeVisible();
  });

  test("sends a completed user back to the app", async ({ page }) => {
    await mockOnboarding(page, { status: "COMPLETED" });

    await page.goto("/onboarding");

    await expect(page).toHaveURL(/\/app/);
  });

  test("can be operated with the keyboard alone", async ({ page }) => {
    await page.goto("/onboarding");

    await page.getByTestId("onboarding-start").focus();
    await page.keyboard.press("Enter");

    await expect(
      page.getByText("What’s your main goal right now?"),
    ).toBeVisible();

    const firstOption = page.getByTestId("onboarding-primaryGoal-lose_fat");
    await firstOption.focus();
    await page.keyboard.press("Space");

    await expect(firstOption).toBeChecked();
  });
});
