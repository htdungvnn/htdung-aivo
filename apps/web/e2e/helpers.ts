import type { Page, Route } from "@playwright/test";

/**
 * The helpers of the end-to-end suite.
 *
 * The API is not running during the suite, so the requests of the signed-in
 * area are intercepted and answered with an in-memory session. The tests
 * therefore verify the screens themselves, never the API.
 */

import { LOCALE_STORAGE_KEY } from "@/src/features/settings/locale";

/**
 * Wait until the page has hydrated.
 *
 * A click on a control of the server-rendered markup is lost while React
 * has not attached its listeners yet. A test that clicks therefore waits
 * for the hydration first.
 */
export async function waitForHydration(page: Page) {
  await page.waitForFunction(() => {
    const button = document.querySelector(
      'button[aria-controls="mobile-menu"]',
    );

    if (!button) {
      return false;
    }

    // React attaches its props to the element once it hydrates it.
    return Object.keys(button).some((key) => key.startsWith("__reactProps"));
  });
}

/**
 * Pin the language of the visitor.
 *
 * The language of AIVO is a preference of the browser, so a test that
 * switches it would change the language of every test that runs after it.
 * The suite writes the preference before the first request instead.
 *
 * The pin never overwrites a language the visitor chose in the test, so a
 * test that checks that the language survives a reload still works.
 */
export async function useVietnamese(page: Page) {
  await page.addInitScript(
    ([key, value]) => {
      if (window.localStorage.getItem(key as string) === null) {
        window.localStorage.setItem(key as string, value as string);
      }
    },
    [LOCALE_STORAGE_KEY, "vi"] as const,
  );
}

/**
 * Forget the pinned language of the visitor.
 *
 * A test that switches the language calls this, so the preference of the
 * browser is no longer overwritten on the next navigation.
 */
export async function useFreeLanguage(page: Page) {
  await page.addInitScript(
    ([key]) => {
      window.localStorage.removeItem(key as string);
    },
    [LOCALE_STORAGE_KEY] as const,
  );
}

/**
 * Check whether a request belongs to the API.
 *
 * The app is served on the port of the preview server, so every other port
 * is the API.
 */
export const isApi = (url: URL) => url.port !== "4173" && url.port !== "5173";

/**
 * Answer a request with a JSON body.
 *
 * The API lives on another origin, so the response needs the CORS headers the
 * real API sends.
 */
export async function fulfillJson(
  route: Route,
  status: number,
  body: unknown,
) {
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
 *
 * The screens of the signed-in area are only rendered once the session is
 * validated and the onboarding is known, so every test of the area needs
 * this.
 */
export async function signIn(page: Page) {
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
}