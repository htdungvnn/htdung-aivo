import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ScheduleTodaySummary } from "./schedule-today-summary";

let day: unknown = null;
let failure = false;

vi.mock("./api", () => ({
  getScheduleToday: async () => {
    if (failure) {
      throw new Error("offline");
    }

    return day;
  },
}));

function item(id: string, startTime: string, title: string, status: string) {
  return {
    id,
    startTime,
    title,
    status,
    type: "WORKOUT",
    durationMinutes: 30,
    isLocked: false,
  };
}

describe("the schedule summary of the plan", () => {
  beforeEach(() => {
    day = null;
    failure = false;
  });

  it("lists today's activities and links to the full day", async () => {
    day = {
      items: [item("a", "07:00", "Chạy bộ nhẹ", "PLANNED")],
      summary: { completedItems: 0, totalItems: 1 },
      conflicts: [],
    };

    render(<ScheduleTodaySummary />);

    await waitFor(() => expect(screen.getByText("07:00")).toBeInTheDocument());
    expect(screen.getByRole("link")).toHaveAttribute("href", "/plan/today");
  });

  it("stays quiet when the schedule cannot be loaded", async () => {
    failure = true;

    render(<ScheduleTodaySummary />);

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/plan/today");
  });
});
