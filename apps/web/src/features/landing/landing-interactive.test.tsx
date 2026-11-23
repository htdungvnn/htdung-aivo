import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PlanListResponse } from "@aivo/types";

import { DayExplorer } from "./components/day-explorer";
import { LandingAuthProvider } from "./components/landing-auth-provider";
import { PricingSection } from "./components/pricing-section";
import { ProgressExplorer } from "./components/progress-explorer";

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

describe("the progress explorer of the landing page", () => {
  it("says that its numbers are an example", () => {
    render(<ProgressExplorer />);

    expect(screen.getByText("Dữ liệu minh hoạ")).toBeInTheDocument();
  });

  it("opens on the body and switches to another signal", async () => {
    const user = userEvent.setup();
    render(<ProgressExplorer />);

    const tabs = screen.getAllByRole("tab");
    // The name of a tab is its label: the icon beside it is decorative.
    expect(
      tabs.map((tab) => tab.textContent?.replace(/^\p{Extended_Pictographic}\s*/u, "")),
    ).toEqual(["Cơ thể", "Dinh dưỡng", "Tập luyện", "Thói quen"]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("explorer-panel-body")).toBeInTheDocument();

    await user.click(tabs[1]!);

    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("explorer-panel-nutrition")).toBeInTheDocument();
    expect(screen.queryByTestId("explorer-panel-body")).toBeNull();
  });

  it("moves between the tabs with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<ProgressExplorer />);

    const tabs = screen.getAllByRole("tab");
    tabs[0]!.focus();

    await user.keyboard("{ArrowRight}");
    expect(tabs[1]).toHaveFocus();
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{End}");
    expect(tabs[3]).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(tabs[0]).toHaveFocus();
  });

  it("redraws the weight for the period the visitor chooses", async () => {
    const user = userEvent.setup();
    render(<ProgressExplorer />);

    const panel = screen.getByTestId("explorer-panel-body");
    expect(within(panel).getByTestId("explorer-change").textContent).toContain(
      "-5,8 kg",
    );
    expect(within(panel).getAllByTestId("sample-point")).toHaveLength(12);

    await user.click(within(panel).getByRole("button", { name: "4 tuần" }));

    expect(within(panel).getByTestId("explorer-change").textContent).toContain(
      "-2,4 kg",
    );
    expect(within(panel).getAllByTestId("sample-point")).toHaveLength(4);
  });

  it("names the value of a point for the keyboard and the screen reader", () => {
    render(<ProgressExplorer />);

    const panel = screen.getByTestId("explorer-panel-body");
    const [first, second] = within(panel).getAllByTestId("sample-point");

    // The chart takes one Tab stop: the first point holds it.
    expect(first).toHaveAttribute("tabindex", "0");
    expect(second).toHaveAttribute("tabindex", "-1");

    act(() => first!.focus());

    // A weight keeps one decimal everywhere in AIVO.
    expect(first).toHaveAccessibleName("Tuần 1: 78,0 kg");
    expect(within(panel).getByTestId("sample-tooltip").textContent).toContain(
      "78,0 kg",
    );
  });

  it("walks the points of a chart with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<ProgressExplorer />);

    const points = within(
      screen.getByTestId("explorer-panel-body"),
    ).getAllByTestId("sample-point");

    act(() => points[0]!.focus());
    await user.keyboard("{ArrowRight}");

    expect(points[1]).toHaveFocus();
    // The Tab stop follows, so leaving and coming back lands on that point.
    expect(points[1]).toHaveAttribute("tabindex", "0");
    expect(points[0]).toHaveAttribute("tabindex", "-1");

    await user.keyboard("{End}");
    expect(points.at(-1)).toHaveFocus();
  });
});

describe("the day explorer of the landing page", () => {
  it("shows the meals and the workout of the day the visitor picks", async () => {
    const user = userEvent.setup();
    render(<DayExplorer />);

    expect(screen.getByTestId("day-calories").textContent).toContain("1.820");
    expect(screen.getByTestId("day-workout").textContent).toContain("Thân trên");

    await user.click(screen.getByRole("button", { name: "T7" }));

    expect(screen.getByTestId("day-calories").textContent).toContain("2.240");
    expect(screen.getByRole("button", { name: "T7" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("says when a day is a day of rest", async () => {
    const user = userEvent.setup();
    render(<DayExplorer />);

    await user.click(screen.getByRole("button", { name: "CN" }));

    expect(screen.getByTestId("day-workout").textContent).toContain("Ngày nghỉ");
  });
});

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
