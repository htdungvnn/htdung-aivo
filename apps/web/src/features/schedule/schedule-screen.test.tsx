import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ScheduleDayResponse, ScheduleWeekResponse } from "@aivo/types";

import { ScheduleTodayScreen } from "./schedule-today-screen";
import { ScheduleWeekScreen } from "./schedule-week-screen";

const getScheduleToday = vi.fn();
const getScheduleWeek = vi.fn();
const updateScheduleItem = vi.fn();
const skipScheduleItem = vi.fn();

vi.mock("./api", () => ({
  getScheduleToday: () => getScheduleToday(),
  getScheduleWeek: () => getScheduleWeek(),
  updateScheduleItem: (id: string, changes: unknown) =>
    updateScheduleItem(id, changes),
  skipScheduleItem: (id: string, reason?: unknown) => skipScheduleItem(id, reason),
}));

const item = {
  id: "item-1",
  userId: "user-1",
  date: "2026-11-16",
  type: "WORKOUT" as const,
  titleKey: "schedule.item.workout",
  title: "Training session",
  description: null,
  startTime: "18:30",
  endTime: "19:15",
  durationMinutes: 45,
  priority: "HIGH" as const,
  status: "PLANNED" as const,
  source: "AI" as const,
  relatedEntityId: null,
  isLocked: false,
  reason: "PREFERRED_WINDOW" as const,
  explanation: null,
  metadata: null,
  createdAt: "2026-11-16T00:00:00.000Z",
  updatedAt: "2026-11-16T00:00:00.000Z",
};

const day: ScheduleDayResponse = {
  date: "2026-11-16",
  weekday: 0,
  timezone: "Asia/Ho_Chi_Minh",
  items: [item],
  summary: {
    totalItems: 1,
    completedItems: 0,
    missedItems: 0,
    remainingItems: 1,
    workoutMinutes: 45,
  },
  conflicts: [],
  updatedAt: "2026-11-16T00:00:00.000Z",
};

const week: ScheduleWeekResponse = {
  from: "2026-11-16",
  to: "2026-11-22",
  timezone: "Asia/Ho_Chi_Minh",
  days: [
    {
      date: "2026-11-16",
      weekday: 0,
      items: [item],
      summary: {
        totalItems: 1,
        completedItems: 0,
        missedItems: 0,
        remainingItems: 1,
        workoutMinutes: 45,
      },
    },
  ],
  // The totals of the week come from the server.
  summary: {
    workoutItems: 1,
    recoveryItems: 0,
    totalItems: 1,
    completedItems: 0,
    missedItems: 0,
    remainingItems: 1,
    workoutMinutes: 45,
  },
  conflicts: [],
  updatedAt: "2026-11-16T00:00:00.000Z",
};

describe("the schedule of the day", () => {
  beforeEach(() => {
    getScheduleToday.mockReset();
    updateScheduleItem.mockReset();
    skipScheduleItem.mockReset();
  });

  it("shows the activities the API returned", async () => {
    getScheduleToday.mockResolvedValue(day);

    render(<ScheduleTodayScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("schedule-today-list")).toBeInTheDocument();
    });

    expect(screen.getByText("18:30")).toBeInTheDocument();
    expect(screen.getByText("Buổi tập")).toBeInTheDocument();
    expect(screen.getByText("Đây là khung giờ bạn thường tập.")).toBeInTheDocument();
  });

  it("shows the failure when the day cannot be read", async () => {
    getScheduleToday.mockRejectedValue(new Error("boom"));

    render(<ScheduleTodayScreen />);

    await waitFor(() => {
      expect(screen.getByText("Không tải được lịch")).toBeInTheDocument();
    });
  });

  it("shows an empty state when the day has no activity", async () => {
    getScheduleToday.mockResolvedValue({
      ...day,
      items: [],
      summary: {
        totalItems: 0,
        completedItems: 0,
        missedItems: 0,
        remainingItems: 0,
        workoutMinutes: 0,
      },
    });

    render(<ScheduleTodayScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("schedule-empty")).toBeInTheDocument();
    });
  });

  it("completes an activity when the user asks for it", async () => {
    getScheduleToday.mockResolvedValue(day);
    updateScheduleItem.mockResolvedValue({
      item: { ...item, status: "COMPLETED" },
      conflicts: [],
    });

    render(<ScheduleTodayScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("schedule-complete-item-1")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("schedule-complete-item-1"));

    await waitFor(() => {
      expect(updateScheduleItem).toHaveBeenCalledWith("item-1", {
        status: "COMPLETED",
      });
    });
  });
});

describe("the schedule of the week", () => {
  beforeEach(() => {
    getScheduleWeek.mockReset();
  });

  it("shows the days the API returned", async () => {
    getScheduleWeek.mockResolvedValue(week);

    render(<ScheduleWeekScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("schedule-week-days")).toBeInTheDocument();
    });

    expect(screen.getByTestId("schedule-day-2026-11-16")).toBeInTheDocument();
    expect(screen.getByText("Thứ hai")).toBeInTheDocument();
  });

  it("shows the totals the server counted and never counts the days", async () => {
    // The totals differ from the one day of the fixture on purpose: the
    // screen must show what the engine counted.
    getScheduleWeek.mockResolvedValue({
      ...week,
      summary: {
        ...week.summary,
        workoutItems: 4,
        recoveryItems: 2,
        totalItems: 19,
        completedItems: 7,
      },
    });

    render(<ScheduleWeekScreen />);

    const summary = await screen.findByTestId("schedule-week-summary");

    expect(summary.textContent).toContain("Buổi tập4");
    expect(summary.textContent).toContain("Buổi hồi phục2");
    expect(summary.textContent).toContain("Hoạt động19");
    // The completed activities have their own label.
    expect(summary.textContent).toContain("Đã hoàn thành7");
  });

  it("shows the failure when the week cannot be read", async () => {
    getScheduleWeek.mockRejectedValue(new Error("missing"));

    render(<ScheduleWeekScreen />);

    await waitFor(() => {
      expect(screen.getByText("Không tải được lịch")).toBeInTheDocument();
    });
  });
});
