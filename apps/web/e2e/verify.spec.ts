import { expect, test } from "@playwright/test";

/**
 * The verification screen receives the email address through the query string
 * and only submits when exactly six digits have been entered.
 *
 * The page reads `useSearchParams()`, so the server renders nothing and the
 * content appears after hydration. Every assertion therefore waits for a
 * client-rendered element first.
 *
 * The default language of AIVO is Vietnamese, so the screen renders in
 * Vietnamese until the visitor chooses another language.
 */
test.describe("verification page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/verify?email=user%40example.com");
    // Wait for the hydration to render the form.
    await expect(page.getByTestId("otp-input")).toBeVisible();
  });

  test("shows the address the code was sent to", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Kiểm tra email của bạn" }),
    ).toBeVisible();
    await expect(
      page.getByText("user@example.com", { exact: true }),
    ).toBeVisible();
  });

  test("keeps the submit button disabled until six digits are entered", async ({
    page,
  }) => {
    const submit = page.getByRole("button", { name: "Xác thực" });
    await expect(submit).toBeDisabled();

    await page.getByTestId("otp-input").fill("12345");
    await expect(submit).toBeDisabled();

    await page.getByTestId("otp-input").fill("123456");
    await expect(submit).toBeEnabled();
  });

  test("accepts only digits in the code field", async ({ page }) => {
    await page.getByTestId("otp-input").fill("12ab34");
    await expect(page.getByTestId("otp-input")).toHaveValue("1234");
  });

  test("shows a resend cooldown before the code can be resent", async ({
    page,
  }) => {
    await expect(
      page.getByRole("button", { name: /Gửi lại mã sau \d{2}:\d{2}/ }),
    ).toBeVisible();
  });

  test("offers a link back to the login screen", async ({ page }) => {
    await expect(
      page.getByRole("link", { name: "Đổi email khác" }),
    ).toBeVisible();
  });
});
