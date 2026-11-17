import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SubscriptionScreen } from "./subscription-screen";

const getBillingPlans = vi.fn();
const getSubscription = vi.fn();
const getEntitlements = vi.fn();
const getTrial = vi.fn();
const getUsage = vi.fn();
const startCheckout = vi.fn();
const cancelSubscription = vi.fn();
const resumeSubscription = vi.fn();
const openPortal = vi.fn();
const restorePurchases = vi.fn();

vi.mock("./api", () => ({
  getBillingPlans: () => getBillingPlans(),
  getSubscription: () => getSubscription(),
  getEntitlements: () => getEntitlements(),
  getTrial: () => getTrial(),
  getUsage: () => getUsage(),
  startCheckout: (...args: unknown[]) => startCheckout(...args),
  cancelSubscription: () => cancelSubscription(),
  resumeSubscription: () => resumeSubscription(),
  openPortal: () => openPortal(),
  restorePurchases: () => restorePurchases(),
}));

const plans = [
  {
    plan: "FREE",
    priceVersion: "AIVO_FREE_V1",
    currency: "VND",
    monthlyPriceVnd: 0,
    annualPriceVnd: 0,
    trialDays: 7,
    entitlements: [],
  },
  {
    plan: "PRO",
    priceVersion: "AIVO_PRO_V1",
    currency: "VND",
    monthlyPriceVnd: 149000,
    annualPriceVnd: 1490000,
    trialDays: 7,
    entitlements: [],
  },
];

const trial = {
  eligible: false,
  active: false,
  startedAt: null,
  endsAt: null,
  daysRemaining: null,
  trialDays: 7,
};

const freeEntitlements = [
  { feature: "AI_COACH", enabled: true, limit: 10, window: "WEEKLY" },
  { feature: "MEAL_PLAN", enabled: false, limit: null, window: "MONTHLY" },
];

describe("SubscriptionScreen", () => {
  beforeEach(() => {
    getBillingPlans.mockReset().mockResolvedValue({ plans });
    getSubscription.mockReset().mockResolvedValue({
      subscription: null,
      effectivePlan: "FREE",
      effectiveStatus: "FREE",
      entitlements: freeEntitlements,
      trial,
    });
    getEntitlements
      .mockReset()
      .mockResolvedValue({
        plan: "FREE",
        status: "FREE",
        entitlements: freeEntitlements,
      });
    getTrial.mockReset().mockResolvedValue(trial);
    getUsage.mockReset().mockResolvedValue({ usages: [] });
    startCheckout.mockReset();
    cancelSubscription.mockReset();
    resumeSubscription.mockReset();
    openPortal.mockReset();
    restorePurchases.mockReset();
  });

  it("reads the entitlements and the trial of the user", async () => {
    render(<SubscriptionScreen />);

    await waitFor(() => {
      expect(getEntitlements).toHaveBeenCalled();
    });

    expect(getTrial).toHaveBeenCalled();
  });

  it("shows the matrix of the entitlements of the plan", async () => {
    render(<SubscriptionScreen />);

    const section = await screen.findByTestId("subscription-entitlements");

    // One name for the AI across the app: the tab is "Trợ lý AI".
    expect(section).toHaveTextContent("Trợ lý AI");
    expect(section).toHaveTextContent("Kế hoạch bữa ăn");
  });

  it("says which features need an upgrade", async () => {
    render(<SubscriptionScreen />);

    const section = await screen.findByTestId("subscription-entitlements");

    expect(section).toHaveTextContent("Cần nâng cấp");
  });

  it("shows the trial that runs", async () => {
    getSubscription.mockResolvedValue({
      subscription: null,
      effectivePlan: "PRO",
      effectiveStatus: "TRIALING",
      entitlements: freeEntitlements,
      trial: { ...trial, active: true, daysRemaining: 3 },
    });
    getTrial.mockResolvedValue({ ...trial, active: true, daysRemaining: 3 });

    render(<SubscriptionScreen />);

    const banner = await screen.findByTestId("subscription-trial");

    expect(banner).toHaveTextContent("3");
  });

  it("shows the trial that may still start", async () => {
    getTrial.mockResolvedValue({ ...trial, eligible: true });

    render(<SubscriptionScreen />);

    const banner = await screen.findByTestId("subscription-trial-available");

    expect(banner).toBeInTheDocument();
  });

  it("says it is a beta when the user chooses a plan, and charges nothing", async () => {
    const user = userEvent.setup();
    render(<SubscriptionScreen />);

    const choose = await screen.findByRole("button", { name: "Chọn gói này" });
    await user.click(choose);

    const dialog = screen.getByRole("dialog", { name: "Phiên bản beta" });
    expect(dialog).toHaveTextContent("chưa nhận thanh toán");
    // The payment is never started while AIVO is a beta.
    expect(startCheckout).not.toHaveBeenCalled();
    // The focus moves into the dialog, on its only action.
    expect(within(dialog).getByRole("button", { name: "Đã hiểu" })).toHaveFocus();
  });

  it("closes the beta notice and gives the focus back", async () => {
    const user = userEvent.setup();
    render(<SubscriptionScreen />);

    const choose = await screen.findByRole("button", { name: "Chọn gói này" });
    await user.click(choose);
    await user.click(screen.getByRole("button", { name: "Đã hiểu" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(choose).toHaveFocus();

    await user.click(choose);
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("says it is a beta when the user restores the purchases", async () => {
    const user = userEvent.setup();
    render(<SubscriptionScreen />);

    const section = await screen.findByTestId("subscription-restore");
    await user.click(
      within(section).getByRole("button", { name: "Khôi phục giao dịch" }),
    );

    expect(
      screen.getByRole("dialog", { name: "Phiên bản beta" }),
    ).toBeInTheDocument();
    expect(restorePurchases).not.toHaveBeenCalled();
  });

  it("says it is a beta when the subscriber manages the payment", async () => {
    getSubscription.mockResolvedValue({
      subscription: {
        id: "sub-1",
        userId: "user-1",
        plan: "PRO",
        status: "TRIALING",
        billingInterval: null,
        trialStartedAt: "2026-11-10T00:00:00.000Z",
        trialEndsAt: "2026-11-17T00:00:00.000Z",
        currentPeriodStartedAt: null,
        currentPeriodEndsAt: null,
        cancelAtPeriodEnd: false,
        provider: null,
        providerCustomerId: null,
        providerSubscriptionId: null,
        createdAt: "2026-11-10T00:00:00.000Z",
        updatedAt: "2026-11-10T00:00:00.000Z",
      },
      effectivePlan: "PRO",
      effectiveStatus: "TRIALING",
      entitlements: freeEntitlements,
      trial,
    });
    const user = userEvent.setup();
    render(<SubscriptionScreen />);

    await user.click(await screen.findByTestId("subscription-manage"));

    expect(
      screen.getByRole("dialog", { name: "Phiên bản beta" }),
    ).toBeInTheDocument();
    expect(openPortal).not.toHaveBeenCalled();
  });
});
