import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/src/lib/api";

import { SubscriptionScreen } from "./subscription-screen";

const goToCheckout = vi.fn();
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
  goToCheckout: (...args: unknown[]) => goToCheckout(...args),
  cancelSubscription: () => cancelSubscription(),
  resumeSubscription: () => resumeSubscription(),
  openPortal: () => openPortal(),
  restorePurchases: () => restorePurchases(),
  // The referral panel has tests of its own; here it stays quiet.
  getReferral: () => new Promise(() => {}),
  redeemReferral: vi.fn(),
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
    // The gateway is not configured unless a test says otherwise.
    startCheckout
      .mockReset()
      .mockRejectedValue(
        new ApiError("BILLING_PROVIDER_UNAVAILABLE", "Not available."),
      );
    goToCheckout.mockReset();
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

  it("says it is a beta while the gateway is not configured, and charges nothing", async () => {
    const user = userEvent.setup();
    render(<SubscriptionScreen />);

    const choose = await screen.findByRole("button", { name: "Chọn gói này" });
    await user.click(choose);

    const dialog = await screen.findByRole("dialog", { name: "Phiên bản beta" });
    expect(dialog).toHaveTextContent("chưa nhận thanh toán");
    // The browser never leaves for a payment page.
    expect(goToCheckout).not.toHaveBeenCalled();
    // The focus moves into the dialog, on its only action.
    expect(within(dialog).getByRole("button", { name: "Đã hiểu" })).toHaveFocus();
  });

  it("opens the beta notice without a checkout call when the API reports no gateway", async () => {
    getBillingPlans.mockResolvedValue({ plans, checkoutAvailable: false });
    const user = userEvent.setup();
    render(<SubscriptionScreen />);

    await user.click(await screen.findByRole("button", { name: "Chọn gói này" }));

    expect(await screen.findByRole("dialog", { name: "Phiên bản beta" })).toBeInTheDocument();
    expect(startCheckout).not.toHaveBeenCalled();
  });

  it("starts the yearly checkout of SePay by default", async () => {
    const checkout = {
      id: "AIVO20261119ABC",
      url: "https://pay-sandbox.sepay.vn/v1/checkout/init",
      method: "POST",
      fields: { signature: "s" },
      expiresAt: "2026-11-19T05:00:00.000Z",
    };
    startCheckout.mockResolvedValue(checkout);
    const user = userEvent.setup();
    render(<SubscriptionScreen />);

    await user.click(await screen.findByRole("button", { name: "Chọn gói này" }));

    await waitFor(() => expect(goToCheckout).toHaveBeenCalledWith(checkout));
    expect(startCheckout).toHaveBeenCalledWith("PRO", "ANNUAL");
  });

  it("starts the monthly checkout once the user picks the month", async () => {
    startCheckout.mockResolvedValue({
      id: "AIVO1",
      url: "https://pay-sandbox.sepay.vn/v1/checkout/init",
      method: "POST",
      fields: {},
      expiresAt: "2026-11-19T05:00:00.000Z",
    });
    const user = userEvent.setup();
    render(<SubscriptionScreen />);

    const toggle = await screen.findByTestId("subscription-interval");
    await user.click(within(toggle).getByRole("button", { name: "Tháng" }));
    await user.click(screen.getByRole("button", { name: "Chọn gói này" }));

    await waitFor(() =>
      expect(startCheckout).toHaveBeenCalledWith("PRO", "MONTHLY"),
    );
  });

  it("shows the yearly saving of a plan", async () => {
    render(<SubscriptionScreen />);

    const plansSection = await screen.findByTestId("subscription-plans");

    // 149,000 × 12 − 1,490,000 = 298,000 đồng a year.
    expect(plansSection).toHaveTextContent("298");
  });

  it("says that the payment went through when SePay sends the user back", async () => {
    window.history.replaceState(null, "", "/profile/subscription?payment=success&invoice=AIVO1");

    render(<SubscriptionScreen />);

    expect(
      await screen.findByText(/Thanh toán thành công/),
    ).toBeInTheDocument();
    // The result is consumed, so a reload never shows it again.
    expect(window.location.search).toBe("");
  });

  it("offers to renew a prepaid plan instead of a cancellation", async () => {
    getSubscription.mockResolvedValue({
      subscription: {
        id: "sub-1",
        userId: "user-1",
        plan: "PRO",
        status: "ACTIVE",
        billingInterval: "MONTHLY",
        trialStartedAt: null,
        trialEndsAt: null,
        currentPeriodStartedAt: "2026-11-19T00:00:00.000Z",
        currentPeriodEndsAt: "2026-12-19T00:00:00.000Z",
        cancelAtPeriodEnd: true,
        provider: "sepay",
        providerCustomerId: null,
        providerSubscriptionId: "AIVO1",
        createdAt: "2026-11-19T00:00:00.000Z",
        updatedAt: "2026-11-19T00:00:00.000Z",
      },
      effectivePlan: "PRO",
      effectiveStatus: "ACTIVE",
      entitlements: freeEntitlements,
      trial,
    });

    render(<SubscriptionScreen />);

    expect(await screen.findByTestId("subscription-prepaid")).toHaveTextContent(
      "2026-12-19",
    );
    expect(screen.getByRole("button", { name: "Gia hạn" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Tiếp tục gói" })).toBeNull();
  });

  it("closes the beta notice and gives the focus back", async () => {
    const user = userEvent.setup();
    render(<SubscriptionScreen />);

    const choose = await screen.findByRole("button", { name: "Chọn gói này" });
    await user.click(choose);
    await user.click(await screen.findByRole("button", { name: "Đã hiểu" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(choose).toHaveFocus();

    await user.click(choose);
    await screen.findByRole("dialog", { name: "Phiên bản beta" });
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
