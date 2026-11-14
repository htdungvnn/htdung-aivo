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
      screen.getByRole("button", { name: "Tiếp tục bằng email" }),
    ).toBeInTheDocument();
  });

  it("does not offer password or Apple sign-in", () => {
    render(<LoginPage />);

    expect(screen.queryByLabelText(/mật khẩu|password/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/quên mật khẩu|forgot password/i),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/apple/i)).not.toBeInTheDocument();
  });

  it("rejects an invalid email without calling the API", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.click(
      screen.getByRole("button", { name: "Tiếp tục bằng email" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Vui lòng nhập một địa chỉ email hợp lệ.",
    );
    expect(requestCodeMock).not.toHaveBeenCalled();
  });

  it("requests a code and moves to the verification screen", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email"), "hello@example.com");
    await user.click(
      screen.getByRole("button", { name: "Tiếp tục bằng email" }),
    );

    await waitFor(() => {
      expect(requestCodeMock).toHaveBeenCalledWith("hello@example.com");
    });
    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/verify?email=hello%40example.com");
    });
  });

  it("sends the origin of the browser as the sign-in destination", async () => {
    render(<LoginPage />);

    // Without the origin the API falls back to the first entry of its own
    // allowlist, which is not necessarily the web app the visitor came from.
    const google = screen.getByTestId("google-login");
    await waitFor(() => {
      expect(google).toHaveAttribute(
        "href",
        expect.stringContaining(
          `redirect=${encodeURIComponent(window.location.origin)}`,
        ),
      );
    });
  });
});
