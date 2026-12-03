import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PlanListResponse } from "@aivo/types";

import { LandingAuthProvider } from "./components/landing-auth-provider";
import { PricingSection } from "./components/pricing-section";

const getBillingPlans = vi.fn();

vi.mock("@/src/features/billing/api", () => ({
  getBillingPlans: () => getBillingPlans(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

// The API is not reachable in the unit test, so the visitor stays signed out
// and every call to action leads to the sign-up.
vi.mock("@/src/features/auth/api", () => ({
  getSession: () => Promise.reject(new Error("offline")),
  logout: vi.fn(),
  requestOtp: vi.fn(),
  verifyOtp: vi.fn(),
  AuthApiError: class AuthApiError extends Error {},
}));

function renderPricing() {
  return render(
    <LandingAuthProvider>
      <PricingSection />
    </LandingAuthProvider>,
  );
}

const PLANS: PlanListResponse = {
  plans: [
    {
      plan: "FREE",
      priceVersion: "TEST_FREE",
      currency: "VND",
      monthlyPriceVnd: 0,
      annualPriceVnd: 0,
      trialDays: 14,
      entitlements: [
        { feature: "AI_COACH", enabled: true, limit: 10, window: "WEEKLY" },
        { feature: "MEAL_PLAN", enabled: false, limit: null, window: "MONTHLY" },
        { feature: "HISTORY_DAYS", enabled: true, limit: 7, window: "NONE" },
      ],
    },
    {
      plan: "PLUS",
      priceVersion: "TEST_PLUS",
      currency: "VND",
      // Prices that the catalogue of AIVO does not use, so the test proves
      // the card reads the server and never a constant of its own.
      monthlyPriceVnd: 99_000,
      annualPriceVnd: 990_000,
      trialDays: 14,
      entitlements: [
        { feature: "AI_COACH", enabled: true, limit: 200, window: "MONTHLY" },
        { feature: "MEAL_PLAN", enabled: true, limit: 4, window: "MONTHLY" },
        { feature: "HISTORY_DAYS", enabled: true, limit: 365, window: "NONE" },
      ],
    },
    {
      plan: "PRO",
      priceVersion: "TEST_PRO",
      currency: "VND",
      monthlyPriceVnd: 199_000,
      annualPriceVnd: 1_990_000,
      trialDays: 14,
      entitlements: [
        { feature: "AI_COACH", enabled: true, limit: 1000, window: "MONTHLY" },
        { feature: "MEAL_PLAN", enabled: true, limit: 20, window: "MONTHLY" },
        { feature: "HISTORY_DAYS", enabled: true, limit: null, window: "NONE" },
      ],
    },
  ],
  checkoutAvailable: false,
};

describe("the pricing of the landing page", () => {
  beforeEach(() => {
    getBillingPlans.mockReset();
    getBillingPlans.mockResolvedValue(PLANS);
  });

  it("shows the plans and the prices of the catalogue of the server", async () => {
    renderPricing();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Bắt đầu miễn phí. Nâng cấp khi bạn cần.",
      }),
    ).toBeInTheDocument();

    const plus = await screen.findByTestId("pricing-plan-PLUS");
    expect(plus.textContent).toContain("AIVO Plus");
    // The yearly period is the default, like the subscription screen.
    expect(plus.textContent).toContain("990.000đ");
    expect(plus.textContent).toContain("≈ 82.500đ / tháng");
    expect(plus.textContent).toContain("Tiết kiệm");
    expect(within(screen.getByTestId("pricing-plan-FREE")).getByText("Miễn phí"))
      .toBeInTheDocument();
  });

  it("switches to the monthly prices", async () => {
    const user = userEvent.setup();
    renderPricing();

    await screen.findByTestId("pricing-plan-PLUS");
    expect(screen.getByRole("button", { name: "Theo năm" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Theo tháng" }));

    expect(screen.getByTestId("pricing-plan-PLUS").textContent).toContain(
      "99.000đ",
    );
    expect(screen.getByTestId("pricing-plan-PLUS").textContent).not.toContain(
      "Tiết kiệm",
    );
  });

  it("shows the beta footnote only while no checkout is available", async () => {
    const { unmount } = renderPricing();
    expect(await screen.findByTestId("pricing-beta-note")).toBeInTheDocument();
    unmount();

    getBillingPlans.mockResolvedValue({ ...PLANS, checkoutAvailable: true });
    renderPricing();
    await screen.findByTestId("pricing-plan-PLUS");
    expect(screen.queryByTestId("pricing-beta-note")).not.toBeInTheDocument();
  });

  it("words the call to action of each plan", async () => {
    renderPricing();
    await screen.findByTestId("pricing-plan-PLUS");

    const link = (plan: string) =>
      within(screen.getByTestId(`pricing-plan-${plan}`)).getByRole("link");

    expect(link("FREE")).toHaveTextContent("Bắt đầu miễn phí");
    expect(link("PLUS")).toHaveTextContent("Bắt đầu, dùng thử Pro 14 ngày");
    expect(link("PRO")).toHaveTextContent("Dùng thử Pro 14 ngày miễn phí");
  });

  it("writes every limit the way a person reads it", async () => {
    renderPricing();

    const free = await screen.findByTestId("pricing-plan-FREE");

    expect(free.textContent).toContain("10 / tuần");
    expect(free.textContent).toContain("7 ngày gần nhất");
    expect(free.textContent).toContain("Cần nâng cấp");
    expect(screen.getByTestId("pricing-plan-PRO").textContent).toContain(
      "Không giới hạn",
    );
  });

  it("states the trial the server grants", async () => {
    renderPricing();

    expect(await screen.findByTestId("pricing-trial")).toHaveTextContent("14");
  });

  it("sends every plan to the sign-up", async () => {
    renderPricing();

    await screen.findByTestId("pricing-plan-PLUS");

    for (const plan of ["FREE", "PLUS", "PRO"]) {
      expect(
        within(screen.getByTestId(`pricing-plan-${plan}`)).getByRole("link"),
      ).toHaveAttribute("href", "/login");
    }
  });

  it("says when the prices cannot be read, and reads them again", async () => {
    getBillingPlans.mockRejectedValueOnce(new Error("offline"));
    const user = userEvent.setup();
    renderPricing();

    expect(
      await screen.findByText("Không tải được bảng giá."),
    ).toBeInTheDocument();
    // No price is invented while the catalogue is missing.
    expect(document.body.textContent).not.toMatch(/\d\.000đ/);

    await user.click(screen.getByRole("button", { name: "Thử lại" }));

    await waitFor(() => {
      expect(screen.getByTestId("pricing-plan-PLUS")).toBeInTheDocument();
    });
    expect(getBillingPlans).toHaveBeenCalledTimes(2);
  });
});
