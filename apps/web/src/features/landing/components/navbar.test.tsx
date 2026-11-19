import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { LandingAuthProvider } from "./landing-auth-provider";
import { Navbar } from "./navbar";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/src/features/auth/api", () => ({
  getSession: () => Promise.reject(new Error("offline")),
  logout: vi.fn(),
  requestOtp: vi.fn(),
  verifyOtp: vi.fn(),
  AuthApiError: class AuthApiError extends Error {},
}));

function renderNavbar() {
  return render(
    <LandingAuthProvider>
      <Navbar />
    </LandingAuthProvider>,
  );
}

describe("the mobile menu of the landing navbar", () => {
  it("keeps the closed panel out of the focus order", () => {
    const { container } = renderNavbar();
    const panel = container.querySelector("#mobile-menu");

    expect(panel).toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: /menu/i })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("opens the panel, then closes it with Escape and returns the focus", async () => {
    const user = userEvent.setup();
    const { container } = renderNavbar();
    const toggle = screen.getByRole("button", { name: /menu/i });

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelector("#mobile-menu")).not.toHaveAttribute(
      "inert",
    );

    await user.keyboard("{Escape}");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(container.querySelector("#mobile-menu")).toHaveAttribute("inert");
    expect(toggle).toHaveFocus();
  });
});
