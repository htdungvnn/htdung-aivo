import { expect, test } from "@playwright/test";

import { useVietnamese, waitForHydration } from "./helpers";

/**
 * The appearance and the language preferences.
 *
 * Dark is the default theme and Vietnamese is the default language of AIVO.
 * Both preferences are stored on the device only, so they survive a reload
 * but never travel to the server.
 */
test.describe("dark mode and localization", () => {
  test.beforeEach(async ({ page }) => {
    // The language is a preference of the browser and the suite shares one
    // browser, so every test starts from Vietnamese.
    await useVietnamese(page);
    await page.goto("/");
    // The preferences are buttons of a client component, so a click before
    // the hydration is lost.
    await waitForHydration(page);
  });

  test("renders the dark theme by default", async ({ page }) => {
    const html = page.locator("html");

    await expect(html).toHaveClass(/dark/);
    await expect(html).toHaveAttribute("lang", "vi");
  });

  test("switches to the light theme and keeps it after a reload", async ({
    page,
  }) => {
    const html = page.locator("html");

    await page.getByRole("button", { name: "Sáng", exact: true }).click();
    await expect(html).not.toHaveClass(/dark/);

    await page.reload();
    await expect(html).not.toHaveClass(/dark/);
  });

  test("switches the language to English and keeps it after a reload", async ({
    page,
  }) => {
    const html = page.locator("html");

    await page.getByRole("button", { name: "English", exact: true }).click();
    await expect(html).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("heading", { level: 1 }),
    ).toContainText("Health & body, optimised.");

    await page.reload();
    await expect(html).toHaveAttribute("lang", "en");
  });

  test("keeps the theme and the language independent", async ({ page }) => {
    const html = page.locator("html");

    await page.getByRole("button", { name: "English", exact: true }).click();
    await page.getByRole("button", { name: "Light", exact: true }).click();

    await expect(html).not.toHaveClass(/dark/);
    await expect(html).toHaveAttribute("lang", "en");
  });

  test("keeps the dark theme when the language changes", async ({ page }) => {
    const html = page.locator("html");

    await page.getByRole("button", { name: "English", exact: true }).click();

    await expect(html).toHaveClass(/dark/);
  });
});
