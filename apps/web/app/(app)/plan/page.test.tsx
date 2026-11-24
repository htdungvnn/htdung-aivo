import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import PlanPage from "@/app/(app)/plan/page";
import HomeMissionsPage from "@/app/(app)/home/missions/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/plan",
}));

vi.mock("@/src/features/missions/missions-widget", () => ({
  MissionsWidget: () => <div data-testid="missions-widget" />,
}));

describe("the Plan destination", () => {
  it("is a real page and no longer a placeholder", () => {
    render(<PlanPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Kế hoạch hành động" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Sắp có")).toBeNull();
    expect(screen.getByTestId("plan-metrics")).toBeInTheDocument();
    expect(screen.getByTestId("plan-timeline-section")).toBeInTheDocument();
    expect(screen.getByTestId("plan-quick-add")).toBeInTheDocument();
    expect(screen.getByTestId("plan-week")).toBeInTheDocument();
    expect(screen.getByTestId("plan-nutrition")).toBeInTheDocument();
    expect(screen.getByTestId("plan-preferences")).toBeInTheDocument();
    expect(screen.queryByTestId("missions-widget")).toBeNull();
  });

  it("opens every section of the plan", () => {
    render(<PlanPage />);

    const expected: Record<string, string> = {
      "plan-section-today": "/plan/today",
      "plan-section-week": "/plan/week",
      "plan-section-calendar": "/plan/calendar",
      "plan-section-missions": "/home/missions",
      "plan-section-nutrition": "/plan/nutrition",
      "plan-section-preferences": "/plan/schedule/preferences",
    };

    for (const [testId, href] of Object.entries(expected)) {
      expect(screen.getByTestId(testId)).toHaveAttribute("href", href);
    }
  });
});

describe("the missions of the home", () => {
  it("shows the missions of the day and a way into the streak", () => {
    render(<HomeMissionsPage />);

    expect(screen.queryByText("Sắp có")).toBeNull();
    expect(screen.getByTestId("missions-widget")).toBeInTheDocument();
    expect(screen.getByTestId("home-missions-streak")).toHaveAttribute(
      "href",
      "/home/streak",
    );
  });
});
