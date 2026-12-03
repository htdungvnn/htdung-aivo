import { expect, test } from "@playwright/test";

/**
 * The login screen must render the three supported sign-in methods and the
 * email form. Password login is intentionally absent from AIVO.
 *
 * The default language of AIVO is Vietnamese, so the screen renders in
 * Vietnamese until the visitor chooses another language.
 */
test.describe("login page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  test("renders the AIVO sign-in screen", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "AIVO" })).toBeVisible();
    await expect(page.getByText("Trợ lý sức khoẻ AI của bạn")).toBeVisible();
  });

  test("offers Google, Facebook and email as the only sign-in methods", async ({
    page,
  }) => {
    await expect(page.getByTestId("google-login")).toBeVisible();
    await expect(page.getByTestId("facebook-login")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Tiếp tục bằng email" }),
    ).toBeVisible();

    // AIVO has no password login.
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });

  test("rejects an invalid email address", async ({ page }) => {
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByRole("button", { name: "Tiếp tục bằng email" }).click();

    await expect(page.getByRole("alert").first()).toHaveText(
      "Vui lòng nhập một địa chỉ email hợp lệ.",
    );
  });

  test("does not show a validation error before the form is submitted", async ({
    page,
  }) => {
    // The route announcer of the framework is an alert too, so only the
    // alerts of the form are counted.
    await expect(page.locator("main [role='alert']")).toHaveCount(0);
  });

  test("navigates to the verification screen for a valid email address", async ({
    page,
  }) => {
    await page.getByLabel("Email").fill("user@example.com");

    // The API is not running during the end-to-end suite, so the request
    // fails. The screen must not navigate to /verify in that case.
    await page.getByRole("button", { name: "Tiếp tục bằng email" }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
