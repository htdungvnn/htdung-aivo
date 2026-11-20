import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ReferralSummary } from "@aivo/types";

import { ApiError } from "@/src/lib/api";

import { ReferralPanel } from "./referral-panel";
import { captureReferralCode, readReferralCode } from "./referral-storage";
import { redeemStoredReferral } from "./redeem-stored-referral";

const getReferral = vi.fn();
const redeemReferral = vi.fn();

vi.mock("./api", () => ({
  getReferral: () => getReferral(),
  redeemReferral: (code: string) => redeemReferral(code),
}));

function summaryOf(overrides: Partial<ReferralSummary> = {}): ReferralSummary {
  return {
    code: "ABCD2345",
    // Numbers the rules of AIVO do not use, so the test proves the panel
    // reads the server.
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

describe("ReferralPanel", () => {
  beforeEach(() => {
    getReferral.mockReset();
    redeemReferral.mockReset();
    window.localStorage.clear();
  });

  it("shows the code of the user and the rules of the server", async () => {
    getReferral.mockResolvedValue(summaryOf());

    render(<ReferralPanel />);

    expect(await screen.findByTestId("referral-code")).toHaveTextContent(
      "ABCD2345",
    );
    expect(screen.getByTestId("referral-panel")).toHaveTextContent(
      "Bạn bè dùng mã của bạn được thêm 4 ngày AIVO Pro. Mỗi người bạn mời được, bạn nhận 2 ngày Pro (tối đa 9 lần).",
    );
  });

  it("copies the invite link with the code when there is no share sheet", async () => {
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

    render(<ReferralPanel />);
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

    render(<ReferralPanel />);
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

    render(<ReferralPanel />);
    await user.type(await screen.findByLabelText("Mã mời"), "ABCD2345");
    await user.click(screen.getByTestId("referral-redeem-submit"));

    expect(
      await screen.findByText("Bạn không thể dùng mã mời của chính mình."),
    ).toBeInTheDocument();
    expect(screen.queryByText("raw message")).not.toBeInTheDocument();
  });

  it("does not call the server for a code of the wrong shape", async () => {
    getReferral.mockResolvedValue(summaryOf());
    const user = userEvent.setup();

    render(<ReferralPanel />);
    await user.type(await screen.findByLabelText("Mã mời"), "abc");
    await user.click(screen.getByTestId("referral-redeem-submit"));

    expect(redeemReferral).not.toHaveBeenCalled();
    expect(
      screen.getByText("Mã mời gồm 8 chữ cái và chữ số."),
    ).toBeInTheDocument();
  });

  it("offers no redemption once the window is over", async () => {
    getReferral.mockResolvedValue(summaryOf({ canRedeem: false }));

    render(<ReferralPanel />);

    expect(await screen.findByTestId("referral-code")).toBeInTheDocument();
    expect(screen.queryByTestId("referral-redeem")).not.toBeInTheDocument();
  });

  it("fills the code the user arrived with", async () => {
    captureReferralCode("?ref=efgh4567");
    getReferral.mockResolvedValue(summaryOf());

    render(<ReferralPanel />);

    expect(await screen.findByLabelText("Mã mời")).toHaveValue("EFGH4567");
  });
});

describe("the invite code of the address", () => {
  beforeEach(() => {
    redeemReferral.mockReset();
    window.localStorage.clear();
  });

  it("keeps only a code of the right shape", () => {
    captureReferralCode("?ref=bad");
    expect(readReferralCode()).toBeNull();

    captureReferralCode("?utm_source=share&ref=abcd2345");
    expect(readReferralCode()).toBe("ABCD2345");
  });

  it("is redeemed once and then forgotten, even when it is refused", async () => {
    captureReferralCode("?ref=ABCD2345");
    redeemReferral.mockRejectedValue(new Error("refused"));

    expect(await redeemStoredReferral()).toBe(false);
    expect(redeemReferral).toHaveBeenCalledWith("ABCD2345");
    expect(readReferralCode()).toBeNull();

    expect(await redeemStoredReferral()).toBe(false);
    expect(redeemReferral).toHaveBeenCalledTimes(1);
  });
});
