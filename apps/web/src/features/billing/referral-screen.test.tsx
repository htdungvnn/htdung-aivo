import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ReferralSummary } from "@aivo/types";

import { ApiError } from "@/src/lib/api";

import { ReferralScreen } from "./referral-screen";

const getReferral = vi.fn();
const redeemReferral = vi.fn();

vi.mock("./api", () => ({
  getReferral: () => getReferral(),
  redeemReferral: (code: string) => redeemReferral(code),
}));

function summaryOf(overrides: Partial<ReferralSummary> = {}): ReferralSummary {
  return {
    code: "ABCD2345",
    inviteeDays: 4,
    inviterDays: 2,
    maxRewards: 9,
    invited: 0,
    rewarded: 0,
    rewardedDays: 0,
    redeemed: false,
    canRedeem: true,
    redeemUntil: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("ReferralScreen", () => {
  beforeEach(() => {
    getReferral.mockReset();
    redeemReferral.mockReset();
    window.localStorage.clear();
  });

  it("shows the code of the user and the rules of the server", async () => {
    getReferral.mockResolvedValue(summaryOf());

    render(<ReferralScreen />);

    expect(await screen.findByTestId("referral-code")).toHaveTextContent(
      "ABCD2345",
    );
    expect(screen.getByTestId("referral-program")).toHaveTextContent(
      "Bạn bè dùng mã nhận ngay 4 ngày Pro.",
    );
  });

  it("counts the friends of the user and the slots that are left", async () => {
    getReferral.mockResolvedValue(summaryOf({ invited: 3, rewarded: 2 }));

    render(<ReferralScreen />);

    expect(await screen.findByTestId("referral-invited")).toHaveTextContent(
      "Đã mời: 3 bạn",
    );
    expect(screen.getByTestId("referral-remaining")).toHaveTextContent(
      "Còn lại: 7 lượt",
    );
  });

  it("copies the invite link when there is no share sheet", async () => {
    getReferral.mockResolvedValue(summaryOf());
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: undefined,
    });

    render(<ReferralScreen />);
    await user.click(await screen.findByTestId("referral-share"));

    expect(writeText).toHaveBeenCalledWith(
      "https://web.aivo.website/?utm_source=share&utm_medium=referral&ref=ABCD2345",
    );
  });

  it("redeems the code of a friend", async () => {
    getReferral.mockResolvedValue(summaryOf());
    redeemReferral.mockResolvedValue(
      summaryOf({ redeemed: true, canRedeem: false }),
    );
    const user = userEvent.setup();

    render(<ReferralScreen />);
    await user.type(await screen.findByLabelText("Mã mời"), "wxyz6789");
    await user.click(screen.getByTestId("referral-redeem-submit"));

    expect(redeemReferral).toHaveBeenCalledWith("WXYZ6789");
    expect(await screen.findByTestId("referral-redeemed")).toHaveTextContent(
      "Đã áp dụng mã mời. Bạn được thêm 4 ngày AIVO Pro.",
    );
  });

  it("explains a refused code in words, not with the raw message", async () => {
    getReferral.mockResolvedValue(summaryOf());
    redeemReferral.mockRejectedValue(
      new ApiError("BILLING_REFERRAL_SELF", "raw message"),
    );
    const user = userEvent.setup();

    render(<ReferralScreen />);
    await user.type(await screen.findByLabelText("Mã mời"), "ABCD2345");
    await user.click(screen.getByTestId("referral-redeem-submit"));

    expect(
      await screen.findByText("Bạn không thể dùng mã mời của chính mình."),
    ).toBeInTheDocument();
    expect(screen.queryByText("raw message")).not.toBeInTheDocument();
  });

  it("offers no redemption once the window is over", async () => {
    getReferral.mockResolvedValue(summaryOf({ canRedeem: false }));

    render(<ReferralScreen />);

    expect(await screen.findByTestId("referral-code")).toBeInTheDocument();
    expect(screen.queryByTestId("referral-redeem")).not.toBeInTheDocument();
  });

  it("offers a retry when the program cannot be loaded", async () => {
    getReferral.mockRejectedValue(new Error("offline"));
    const user = userEvent.setup();

    render(<ReferralScreen />);

    expect(
      await screen.findByText("Không tải được chương trình mời bạn bè."),
    ).toBeInTheDocument();

    getReferral.mockResolvedValue(summaryOf());
    await user.click(screen.getByRole("button", { name: "Thử lại" }));

    expect(await screen.findByTestId("referral-code")).toHaveTextContent(
      "ABCD2345",
    );
  });
});
