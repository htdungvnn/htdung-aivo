import { expect, test } from "@playwright/test";

/**
 * The landing page is the public entry point of the AIVO web app.
 *
 * The suite covers the promises the page makes: the hero communicates the
 * product, the primary call to action works, the sections are present, the
 * navigation is usable on a phone and no unsupported claim is made.
 */
test.describe("landing page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows the product promise in a single headline", async ({ page }) => {
    const headline = page.getByRole("heading", { level: 1 });
    await expect(headline).toBeVisible();
    await expect(headline).toContainText("Your health.");
    await expect(headline).toContainText("One plan.");
    await expect(headline).toContainText("Built around you.");
  });

  test("sends the primary call to action to the login screen", async ({
    page,
  }) => {
    const cta = page.getByTestId("hero-primary-cta").first();
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("href", "/login");

    await cta.click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("offers a secondary call to action that explains the product", async ({
    page,
  }) => {
    const cta = page.getByRole("link", { name: "See how it works" });
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("href", "#how-it-works");
  });

  test("presents every product section", async ({ page }) => {
    for (const id of ["features", "how-it-works", "ai-coach", "progress"]) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }

    await expect(
      page.getByRole("heading", { name: /an ai coach that knows your plan/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /built to work together/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: /see more than the number on the scale/i,
      }),
    ).toBeVisible();
  });

  test("shows the product surfaces as real text, not as images", async ({
    page,
  }) => {
    await expect(page.getByText("Today's plan")).toBeVisible();
    await expect(page.getByText("Weekly progress")).toBeVisible();
    await expect(page.getByText("Upper body").first()).toBeVisible();
    await expect(page.getByText("1,840 kcal").first()).toBeVisible();
  });

  test("makes no unsupported claim", async ({ page }) => {
    const body = await page.locator("body").innerText();

    expect(body).not.toMatch(/users? joined/i);
    expect(body).not.toMatch(/rated/i);
    expect(body).not.toMatch(/nutrition database/i);
    expect(body).not.toMatch(/diagnos/i);
  });

  test("navigates between sections from the desktop navigation", async ({
    page,
  }) => {
    await page
      .getByRole("navigation", { name: "Primary", exact: true })
      .getByRole("link", { name: "AI Coach" })
      .click();

    await expect(page).toHaveURL(/#ai-coach$/);
  });

  test("opens and closes the mobile menu", async ({ page }) => {
    // The viewport is set before the navigation so the mobile layout is the
    // one the page is rendered for.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const toggle = page.getByRole("button", { name: "Open menu" });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await toggle.click();
    await expect(
      page.getByRole("button", { name: "Close menu" }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("navigation", { name: "Primary mobile" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Close menu" }).click();
    await expect(
      page.getByRole("button", { name: "Open menu" }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  test("is reachable by keyboard with a visible focus state", async ({
    page,
  }) => {
    await page.keyboard.press("Tab");

    const skipLink = page.getByRole("link", { name: /skip to content/i });
    await expect(skipLink).toBeFocused();
  });

  test("does not scroll sideways on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    const clientWidth = await page.evaluate(
      () => document.documentElement.clientWidth,
    );

    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test("keeps the page free of blocking console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() !== "error") {
        return;
      }
      const text = message.text();
      // The session check reaches for the API, which is not running during the
      // end-to-end suite. That request failing is expected; a scripting
      // error is not.
      if (text.includes("Failed to load resource")) {
        return;
      }
      errors.push(text);
    });

    await page.goto("/");
    await page.waitForTimeout(500);

    expect(errors).toEqual([]);
  });
});
