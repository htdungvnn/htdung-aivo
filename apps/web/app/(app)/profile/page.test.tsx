import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ProfilePage from "@/app/(app)/profile/page";

const replace = vi.fn();
const logout = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/profile",
}));

vi.mock("@/src/features/auth/api", () => ({
  logout: () => logout(),
}));

describe("the Profile destination", () => {
  beforeEach(() => {
    replace.mockReset();
    logout.mockReset();
  });

  it("signs the user out and opens the sign-in", async () => {
    logout.mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(<ProfilePage />);

    await user.click(screen.getByRole("button", { name: "Đăng xuất" }));

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it("never signs out twice while the request runs", async () => {
    logout.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();

    render(<ProfilePage />);

    const button = screen.getByRole("button", { name: "Đăng xuất" });
    await user.click(button);

    expect(button).toBeDisabled();
    await user.click(button);
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it("stays on the page and says so when the sign-out fails", async () => {
    logout.mockRejectedValue(new Error("offline"));
    const user = userEvent.setup();

    render(<ProfilePage />);

    await user.click(screen.getByRole("button", { name: "Đăng xuất" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    // The raw message of the failure never reaches the screen.
    expect(document.body.textContent).not.toContain("offline");
  });
});
