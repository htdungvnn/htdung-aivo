import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EmptyState, ErrorScreen, ErrorState, LoadingScreen, Metric } from "./index";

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

  it("renders a loading screen with its label", () => {
    render(<LoadingScreen label="Loading your day…" />);

    expect(screen.getByText("Loading your day…")).toBeInTheDocument();
  });

  it("renders an error screen with a retry", () => {
    const onRetry = vi.fn();

    render(
      <ErrorScreen
        title="Could not load your week"
        description="Please try again."
        onRetry={onRetry}
        retryLabel="Try again"
      />,
    );

    // The screen opens a heading of level one: it replaces the whole page.
    expect(
      screen.getByRole("heading", { level: 1, name: /could not load/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Please try again.")).toBeInTheDocument();

    screen.getByRole("button").click();

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("renders a metric with its name and its value", () => {
    render(<Metric label="Weight" value="72.4 kg" />);

    expect(screen.getByText("Weight")).toBeInTheDocument();
    expect(screen.getByText("72.4 kg")).toBeInTheDocument();
  });
});
