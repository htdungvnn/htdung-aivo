import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { NextAction } from "@aivo/types";

import { NextActionCard } from "./next-action-card";

const action: NextAction = {
  kind: "start_workout",
  href: "/plan/workout",
  values: { current: 45, unit: "minutes" },
  targetId: "session-1",
};

describe("the next action card", () => {
  it("shows the action and the reason of the day", () => {
    render(<NextActionCard action={action} />);

    const title = screen.getByTestId("dashboard-next-action-title");
    const reason = screen.getByTestId("dashboard-next-action-reason");

    expect(title.textContent).not.toBe("");
    expect(reason.textContent).not.toBe("");
  });

  it("links the button to the screen of the action", () => {
    render(<NextActionCard action={action} />);

    expect(screen.getByTestId("dashboard-next-action-cta")).toHaveAttribute(
      "href",
      "/plan/workout",
    );
  });

  it("marks the complete day", () => {
    render(
      <NextActionCard
        action={{
          kind: "day_complete",
          href: "/home/missions",
          values: {},
          targetId: null,
        }}
      />,
    );

    expect(screen.getByTestId("dashboard-next-action-title")).toBeTruthy();
  });

  it("says so when the day carries no plan", () => {
    render(<NextActionCard action={null} />);

    expect(screen.getByTestId("dashboard-next-action-empty")).toBeTruthy();
  });

  it("never shows an empty reason when the action carries no number", () => {
    render(
      <NextActionCard
        action={{
          kind: "start_workout",
          href: "/plan/workout",
          values: {},
          targetId: null,
        }}
      />,
    );

    const reason = screen.getByTestId("dashboard-next-action-reason");

    expect(reason.textContent).not.toContain("{");
  });
});
