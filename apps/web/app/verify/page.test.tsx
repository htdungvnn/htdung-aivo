import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import VerifyOtpPage from "@/app/verify/page";

const push = vi.fn();
const requestCodeMock = vi.fn();
const verifyCodeMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams("email=hello%40example.com"),
}));

vi.mock("@/src/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({
    state: "unauthenticated",
    user: null,
    error: errorState,
    errorMessage: errorMessageState,
    requestCode: requestCodeMock,
    verifyCode: verifyCodeMock,
    logout: vi.fn(),
    refresh: vi.fn(),
  }),
}));

let errorState: string | null = null;
let errorMessageState: string | null = null;

describe("VerifyOtpPage", () => {
  beforeEach(() => {
    push.mockReset();
    requestCodeMock.mockReset();
    verifyCodeMock.mockReset();
    errorState = null;
    errorMessageState = null;
  });

  it("shows the address the code was sent to", () => {
    render(<VerifyOtpPage />);

    expect(screen.getByText("hello@example.com")).toBeInTheDocument();
  });

  it("requires 6 digits before the code can be submitted", async () => {
    const user = userEvent.setup();
    render(<VerifyOtpPage />);

    const input = screen.getByTestId("otp-input");
    await user.type(input, "123");

    expect(screen.getByRole("button", { name: "Verify" })).toBeDisabled();
  });

  it("keeps only digits in the code field", async () => {
    const user = userEvent.setup();
    render(<VerifyOtpPage />);

    const input = screen.getByTestId("otp-input");
    await user.type(input, "12a34b5678");

    expect(input).toHaveValue("123456");
  });

  it("verifies the code and moves to the app", async () => {
    const user = userEvent.setup();
    verifyCodeMock.mockResolvedValue({ isNewUser: false });
    render(<VerifyOtpPage />);

    await user.type(screen.getByTestId("otp-input"), "482921");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    await waitFor(() => {
      expect(verifyCodeMock).toHaveBeenCalledWith(
        "hello@example.com",
        "482921",
      );
    });
    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/app");
    });
  });

  it("moves to the app after a successful verification", async () => {
    const user = userEvent.setup();
    verifyCodeMock.mockResolvedValue({ isNewUser: true });
    render(<VerifyOtpPage />);

    await user.type(screen.getByTestId("otp-input"), "482921");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    // Onboarding is a separate feature that is not implemented yet, so the
    // user lands on the home screen either way.
    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/app");
    });
  });

  it("shows the API error message", () => {
    errorState = "OTP_INVALID";
    errorMessageState = "The verification code is invalid.";

    render(<VerifyOtpPage />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The verification code is invalid.",
    );
  });

  it("disables resending during the cooldown", () => {
    render(<VerifyOtpPage />);

    expect(
      screen.getByRole("button", { name: /Resend code in/ }),
    ).toBeDisabled();
  });
});
