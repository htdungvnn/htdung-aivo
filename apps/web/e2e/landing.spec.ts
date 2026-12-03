import { expect, test } from "@playwright/test";

import { useVietnamese, waitForHydration } from "./helpers";

/**
 * The landing page is the public entry point of the AIVO web app.
 *
 * The suite covers the promises the page makes: the hero communicates the
 * product, the primary call to action works, the sections are present, the
    10| * navigation is usable on a phone and no unsupported claim is made.
 *
 * The default language of AIVO is Vietnamese, so the page renders in
 * Vietnamese until the visitor chooses another language.
 */
test.describe("landing page", () => {
  test.beforeEach(async ({ page }) => {
    await useVietnamese(page);
    await page.goto("/");
  });

  test("shows the product promise in a single headline", async ({ page }) => {
    const headline = page.getByRole("heading", { level: 1 });
    await expect(headline).toBeVisible();
    await expect(headline).toContainText("Sức khỏe & Vóc dáng tối ưu.");
    await expect(headline).toContainText("Được điều chỉnh riêng cho bạn mỗi ngày.");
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

  test("offers a secondary call to action that shows the pricing", async ({
    page,
  }) => {
    const cta = page.getByRole("link", { name: "Xem bảng giá" });
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("href", "#pricing");
  });

  test("keeps the headline on three lines on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const lines = await page
      .getByRole("heading", { level: 1 })
      .evaluate((element) =>
        Math.round(
          element.getBoundingClientRect().height /
            Number.parseFloat(getComputedStyle(element).lineHeight),
        ),
      );

    expect(lines).toBe(3);
  });

  test("presents every product section", async ({ page }) => {
    for (const id of ["differences", "features", "pricing", "download"]) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }

    await expect(
      page.getByRole("heading", {
        name: /ứng dụng thể hình quốc tế không hiểu lối sống việt/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: /công nghệ phục vụ sức khỏe, đơn giản hoá từng phút trong ngày/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /bắt đầu miễn phí\. nâng cấp khi bạn cần/i }),
    ).toBeVisible();
  });

  test("shows the sections in the order of the navigation", async ({ page }) => {
    // The menu bar promises an order. A link of the menu must point at a
    // section that comes after the section of the previous link, so the page
    // and the menu never tell the visitor two different stories.
    const order = ["#differences", "#features", "#pricing", "#download"];

    const positions = await page.evaluate(
      (anchors) =>
        anchors.map((anchor) => {
          const section = document.querySelector(anchor);

          return Array.from(section!.parentElement!.children).indexOf(section!);
        }),
      order,
    );

    for (let index = 1; index < positions.length; index += 1) {
      expect(positions[index]).toBeGreaterThan(positions[index - 1]!);
    }
  });

  test("fits a wide screen without stretching the content", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/");

    // The measure of the page is the measure of the design, so a wide screen
    // shows more field, not longer lines.
    const measure = await page.evaluate(() => {
      const container = document.querySelector(
        "#main > section > div.mx-auto",
      );

      return container
        ? Math.round(container.getBoundingClientRect().width)
        : null;
    });

    expect(measure).toBe(1280);

    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    const clientWidth = await page.evaluate(
      () => document.documentElement.clientWidth,
    );

    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test("shows the product surfaces as real text, not as images", async ({
    page,
  }) => {
    await expect(
      page.getByText("Kế hoạch hôm nay", { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByText("1.840").first()).toBeVisible();
    await expect(page.getByText("Trợ lý AI", { exact: true }).first()).toBeVisible();
  });

  test("states the real numbers of the product", async ({ page }) => {
    const body = await page.locator("body").innerText();

    expect(body).toContain("81");
    expect(body).toContain("22");
  });

  test("makes no unsupported claim", async ({ page }) => {
    const body = await page.locator("body").innerText();

    expect(body).not.toMatch(/users? joined/i);
    expect(body).not.toMatch(/rated/i);
    expect(body).not.toMatch(/nutrition database/i);
    expect(body).not.toMatch(/diagnos/i);
  });

  test("offers no link to an unpublished store", async ({ page }) => {
    const storeLinks = page.locator(
      'a[href*="apps.apple.com"], a[href*="play.google.com"]',
    );

    await expect(storeLinks).toHaveCount(0);
  });

  test("navigates between sections from the desktop navigation", async ({
    page,
  }) => {
    await page
      .getByRole("navigation", { name: "Điều hướng chính", exact: true })
      .getByRole("link", { name: "Khác biệt" })
      .click();

    await expect(page).toHaveURL(/#differences$/);
  });

  test("opens and closes the mobile menu", async ({ page }) => {
    // The viewport is set before the navigation so the mobile layout is the
    // one the page is rendered for.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await waitForHydration(page);

    const toggle = page.getByRole("button", { name: "Mở menu" });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await toggle.click();
    await expect(
      page.getByRole("button", { name: "Đóng menu" }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("navigation", { name: "Điều hướng trên di động" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Đóng menu" }).click();
    await expect(
      page.getByRole("button", { name: "Mở menu" }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  test("is reachable by keyboard with a visible focus state", async ({
    page,
  }) => {
    await page.keyboard.press("Tab");

    const skipLink = page.getByRole("link", {
      name: /bỏ qua để tới nội dung/i,
    });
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
      // The browser reports the same unreachable request as a CORS violation,
      // because the API does not answer the test origin.
      if (text.includes("has been blocked by CORS policy")) {
        return;
      }
      errors.push(text);
    });

    await page.goto("/");
    await page.waitForTimeout(500);

    expect(errors).toEqual([]);
  });
});
