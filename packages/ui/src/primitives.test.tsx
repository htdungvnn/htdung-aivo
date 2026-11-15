import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EmptyState, ErrorState } from "./index";

describe("the shared primitives", () => {
  it("renders an empty state with its action", () => {
    render(
      <EmptyState
        title="No data yet"
        description="Log your first meal to see it here."
        action={<button type="button">Log a meal</button>}
      />,
    );

    expect(screen.getByText("No data yet")).toBeInTheDocument();
    expect(screen.getByText("Log your first meal to see it here.")).toBeInTheDocument();
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("renders an error state with a retry", () => {
    const onRetry = vi.fn();

    render(
      <ErrorState
        title="Could not load your dashboard"
        description="Please try again."
        onRetry={onRetry}
        retryLabel="Try again"
      />,
    );

    expect(screen.getByText("Could not load your dashboard")).toBeInTheDocument();
    expect(screen.getByRole("button")).toHaveTextContent("Try again");
  });

  it("calls the retry of the error state", () => {
    const onRetry = vi.fn();

    render(
      <ErrorState
        title="Could not load your dashboard"
        description="Please try again."
        onRetry={onRetry}
        retryLabel="Try again"
      />,
    );

    screen.getByRole("button").click();

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("opens a heading of level two by default", () => {
    render(<ErrorState title="Could not load your dashboard" />);

    expect(
      screen.getByRole("heading", { level: 2, name: /could not load/i }),
    ).toBeInTheDocument();
  });

  it("opens a heading of level one when it replaces the whole screen", () => {
    render(<ErrorState headingLevel={1} title="Could not load your dashboard" />);

    expect(
      screen.getByRole("heading", { level: 1, name: /could not load/i }),
    ).toBeInTheDocument();
  });
});
