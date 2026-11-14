import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { QuickActions } from "@/src/features/navigation/app-shell";
import { NavigationProvider } from "@/src/features/navigation/navigation-events";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/home",
}));

describe("the quick actions", () => {
  it("offers the actions of the specification", async () => {
    const user = userEvent.setup();

    render(
      <NavigationProvider>
        <QuickActions />
      </NavigationProvider>,
    );

    await user.click(screen.getByTestId("quick-actions-toggle"));

    for (const action of [
      "start_workout",
      "log_food",
      "capture_food",
      "log_weight",
      "ask_aivo",
    ]) {
      expect(screen.getByTestId(`quick-action-${action}`)).toBeInTheDocument();
    }
  });

  it("keeps the actions closed until they are asked for", () => {
    render(
      <NavigationProvider>
        <QuickActions />
      </NavigationProvider>,
    );

    expect(screen.queryByTestId("quick-action-log_food")).not.toBeInTheDocument();
    expect(screen.getByTestId("quick-actions-toggle")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("points every action at a route inside the app", async () => {
    const user = userEvent.setup();

    render(
      <NavigationProvider>
        <QuickActions />
      </NavigationProvider>,
    );

    await user.click(screen.getByTestId("quick-actions-toggle"));

    expect(screen.getByTestId("quick-action-start_workout")).toHaveAttribute(
      "href",
      "/plan/workout",
    );
    expect(screen.getByTestId("quick-action-ask_aivo")).toHaveAttribute(
      "href",
      "/coach",
    );
  });
});