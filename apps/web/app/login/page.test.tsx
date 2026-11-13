import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LoginPage from "@/app/login/page";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/src/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({
    state: "unauthenticated",
    user: null,
    error: null,
    errorMessage: null,
    requestCode: requestCodeMock,
    verifyCode: vi.fn(),
    logout: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const requestCodeMock = vi.fn();

describe("LoginPage", () => {
  beforeEach(() => {
    push.mockReset();
    requestCodeMock.mockReset();
    requestCodeMock.mockResolvedValue(undefined);
  });

  it("offers Google, Facebook and email sign-in", () => {
    render(<LoginPage />);

    expect(screen.getByTestId("google-login")).toBeInTheDocument();
    expect(screen.getByTestId("facebook-login")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Continue with Email" }),
    ).toBeInTheDocument();
  });

  it("does not offer password or Apple sign-in", () => {
    render(<LoginPage />);

    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/forgot password/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/apple/i)).not.toBeInTheDocument();
  });

  it("rejects an invalid email without calling the API", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.click(
      screen.getByRole("button", { name: "Continue with Email" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please enter a valid email address.",
    );
    expect(requestCodeMock).not.toHaveBeenCalled();
  });

  it("requests a code and moves to the verification screen", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email"), "hello@example.com");
    await user.click(
      screen.getByRole("button", { name: "Continue with Email" }),
    );

    await waitFor(() => {
      expect(requestCodeMock).toHaveBeenCalledWith("hello@example.com");
    });
    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/verify?email=hello%40example.com");
    });
  });
});
