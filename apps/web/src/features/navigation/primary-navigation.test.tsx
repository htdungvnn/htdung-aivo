import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PrimaryNavigation } from "@/src/features/navigation/primary-navigation";
import { NavigationProvider } from "@/src/features/navigation/navigation-events";

const pathname = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => pathname(),
}));

function renderNavigation(path: string) {
  pathname.mockReturnValue(path);

  return render(
    <NavigationProvider>
      <PrimaryNavigation />
    </NavigationProvider>,
  );
}

describe("the primary navigation", () => {
  it("offers the five destinations of the specification", () => {
    renderNavigation("/home");

    for (const destination of [
      "home",
      "plan",
      "coach",
      "progress",
      "profile",
    ]) {
      expect(screen.getByTestId(`nav-${destination}`)).toBeInTheDocument();
    }
  });

  it("marks the active destination with aria-current", () => {
    renderNavigation("/progress/streak");

    expect(screen.getByTestId("nav-progress")).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByTestId("nav-home")).not.toHaveAttribute("aria-current");
  });

  it("marks a nested screen with the destination that owns it", () => {
    renderNavigation("/plan/nutrition/scan");

    expect(screen.getByTestId("nav-plan")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("marks nothing when the route is outside the app", () => {
    renderNavigation("/login");

    expect(screen.getByTestId("nav-home")).not.toHaveAttribute("aria-current");
  });

  it("links every destination to its own route", () => {
    renderNavigation("/home");

    expect(screen.getByTestId("nav-home")).toHaveAttribute("href", "/home");
    expect(screen.getByTestId("nav-plan")).toHaveAttribute("href", "/plan");
    expect(screen.getByTestId("nav-coach")).toHaveAttribute("href", "/coach");
    expect(screen.getByTestId("nav-progress")).toHaveAttribute("href", "/progress");
    expect(screen.getByTestId("nav-profile")).toHaveAttribute("href", "/profile");
  });

  it("keeps the padding of the sidebar off the bottom bar", () => {
    // Two competing padding classes are resolved by the order of the
    // stylesheet, so the 12px side padding of the sidebar silently beat the
    // 2px of the bottom bar and cut every label ("Trang...") on a phone.
    pathname.mockReturnValue("/home");

    render(
      <NavigationProvider>
        <PrimaryNavigation orientation="horizontal" />
      </NavigationProvider>,
    );

    const classes = screen.getByTestId("nav-home").className.split(/\s+/);

    expect(classes).toContain("px-0.5");
    expect(classes).not.toContain("px-3");
    expect(classes).not.toContain("py-2.5");
    expect(classes).not.toContain("text-sm");
  });

  it("keeps the padding of the bottom bar off the sidebar", () => {
    renderNavigation("/home");

    const classes = screen.getByTestId("nav-home").className.split(/\s+/);

    expect(classes).toContain("px-3");
    expect(classes).not.toContain("px-0.5");
  });

  it("gives a second copy of the navigation its own test ids", () => {
    // The shell renders the sidebar and the bottom bar at once and hides one
    // with CSS, so two links sharing an id would make every lookup ambiguous.
    pathname.mockReturnValue("/home");

    render(
      <NavigationProvider>
        <PrimaryNavigation />
        <PrimaryNavigation orientation="horizontal" testIdPrefix="tab" />
      </NavigationProvider>,
    );

    expect(screen.getAllByTestId("nav-home")).toHaveLength(1);
    expect(screen.getByTestId("tab-home")).toHaveAttribute("href", "/home");
  });

  it("names the navigation for a screen reader", () => {
    renderNavigation("/home");

    expect(screen.getByRole("navigation", { name: "Điều hướng chính" })).toBeInTheDocument();
  });
});