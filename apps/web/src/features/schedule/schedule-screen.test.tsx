import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ScheduleDayResponse, ScheduleWeekResponse } from "@aivo/types";

import { ScheduleTodayScreen } from "./schedule-today-screen";
import { ScheduleWeekScreen } from "./schedule-week-screen";

const getScheduleToday = vi.fn();
const getScheduleWeek = vi.fn();
const updateScheduleItem = vi.fn();
const skipScheduleItem = vi.fn();
const swapScheduleExercise = vi.fn();
const swapScheduleMeal = vi.fn();

vi.mock("./api", () => ({
  getScheduleToday: (options?: unknown) => getScheduleToday(options),
  getScheduleWeek: () => getScheduleWeek(),
  updateScheduleItem: (id: string, changes: unknown) =>
    updateScheduleItem(id, changes),
  skipScheduleItem: (id: string, reason?: unknown) => skipScheduleItem(id, reason),
  swapScheduleExercise: (id: string, exerciseId: string) =>
    swapScheduleExercise(id, exerciseId),
  swapScheduleMeal: (id: string) => swapScheduleMeal(id),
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
    caloriesBurned: null,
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
        caloriesBurned: null,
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
    caloriesBurned: null,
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
    // The Schedule screen is the one screen that starts the notes.
    expect(getScheduleToday).toHaveBeenCalledWith({ explain: true });
    expect(screen.getByText("Buổi tập")).toBeInTheDocument();
    // The reason sits behind a "Why?" button, so the day reads at a glance.
    expect(screen.getByText("Tại sao?")).toBeInTheDocument();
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
        caloriesBurned: null,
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

describe("the session of a workout", () => {
  const session = {
    focus: "LOWER_BODY",
    recovery: "GOOD",
    warmUp: { activity: "STRETCHING", minutes: 5, met: 2.3 },
    exercises: [
      { exerciseId: "SQUAT", sets: 3, reps: 12, holdSeconds: null, minutes: 20, met: 5 },
      { exerciseId: "PLANK", sets: 3, reps: null, holdSeconds: 40, minutes: 20, met: 3 },
    ],
  };
  const workout = {
    ...item,
    metadata: { session, caloriesBurned: 180 },
  };
  const workoutDay: ScheduleDayResponse = {
    ...day,
    items: [workout],
    summary: { ...day.summary, caloriesBurned: 180 },
  };

  beforeEach(() => {
    getScheduleToday.mockReset();
    skipScheduleItem.mockReset();
    swapScheduleExercise.mockReset();
  });

  it("lists the exercises, the warm-up and the calories of the session", async () => {
    getScheduleToday.mockResolvedValue(workoutDay);

    render(<ScheduleTodayScreen />);

    const list = await screen.findByTestId("schedule-session-item-1");

    expect(list).toHaveTextContent("Khởi động, giãn cơ");
    expect(list).toHaveTextContent("Squat");
    expect(list).toHaveTextContent("3 hiệp × 12 lần");
    expect(list).toHaveTextContent("3 hiệp × giữ 40 giây");
    expect(screen.getByText("Ước tính đốt khoảng 180 kcal")).toBeInTheDocument();
    expect(screen.getByText("Hôm nay dự kiến đốt khoảng 180 kcal")).toBeInTheDocument();
  });

  it("swaps an exercise and shows the new one", async () => {
    getScheduleToday.mockResolvedValue(workoutDay);
    swapScheduleExercise.mockResolvedValue({
      item: {
        ...workout,
        metadata: {
          caloriesBurned: 170,
          session: {
            ...session,
            exercises: [
              { exerciseId: "LUNGE", sets: 3, reps: 10, holdSeconds: null, minutes: 20, met: 4 },
              session.exercises[1],
            ],
          },
        },
      },
      conflicts: [],
      suggestion: null,
    });

    render(<ScheduleTodayScreen />);

    fireEvent.click(await screen.findByRole("button", { name: "Đổi bài Squat" }));

    await waitFor(() => {
      expect(swapScheduleExercise).toHaveBeenCalledWith("item-1", "SQUAT");
    });
    expect(await screen.findByText("Lunge")).toBeInTheDocument();
  });

  it("says when an exercise could not be swapped", async () => {
    getScheduleToday.mockResolvedValue(workoutDay);
    swapScheduleExercise.mockRejectedValue(new Error("no alternative"));

    render(<ScheduleTodayScreen />);

    fireEvent.click(await screen.findByRole("button", { name: "Đổi bài Squat" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it("asks the user before the day changes", async () => {
    getScheduleToday.mockResolvedValue(workoutDay);
    skipScheduleItem.mockResolvedValue({
      item: { ...workout, status: "SKIPPED" },
      conflicts: [],
      suggestion: null,
    });

    render(<ScheduleTodayScreen />);

    fireEvent.click(await screen.findByTestId("schedule-skip-item-1"));
    fireEvent.click(screen.getByTestId("schedule-skip-TIRED"));

    // The sheet appears before the skip runs.
    const sheet = await screen.findByTestId("schedule-skip-confirm");
    expect(sheet).toBeInTheDocument();
    expect(
      screen.getByText("Bạn sẽ nhận buổi tập nhẹ thay cho buổi tập hôm nay."),
    ).toBeInTheDocument();
    expect(skipScheduleItem).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("schedule-skip-confirm-accept"));

    await waitFor(() => {
      expect(skipScheduleItem).toHaveBeenCalledWith("item-1", "TIRED");
    });
  });

  it("keeps the activity when the user cancels the skip", async () => {
    getScheduleToday.mockResolvedValue(workoutDay);

    render(<ScheduleTodayScreen />);

    fireEvent.click(await screen.findByTestId("schedule-skip-item-1"));
    fireEvent.click(screen.getByTestId("schedule-skip-TIRED"));
    fireEvent.click(await screen.findByTestId("schedule-skip-confirm-cancel"));

    await waitFor(() => {
      expect(screen.queryByTestId("schedule-skip-confirm")).toBeNull();
    });
    expect(skipScheduleItem).not.toHaveBeenCalled();
  });

  it("does not warn the user when the day does not change", async () => {
    getScheduleToday.mockResolvedValue(workoutDay);

    render(<ScheduleTodayScreen />);

    fireEvent.click(await screen.findByTestId("schedule-skip-item-1"));
    fireEvent.click(screen.getByTestId("schedule-skip-BUSY"));

    const sheet = await screen.findByTestId("schedule-skip-confirm");
    expect(sheet).toBeInTheDocument();
    expect(
      screen.getByText("Hoạt động này sẽ được đánh dấu là đã bỏ qua."),
    ).toBeInTheDocument();
  });

  it("offers the undo of a skip", async () => {
    getScheduleToday.mockResolvedValue(workoutDay);
    skipScheduleItem.mockResolvedValue({
      item: { ...workout, status: "SKIPPED" },
      conflicts: [],
      suggestion: null,
    });
    updateScheduleItem.mockResolvedValue({
      item: { ...workout, status: "PLANNED" },
      conflicts: [],
    });

    render(<ScheduleTodayScreen />);

    fireEvent.click(await screen.findByTestId("schedule-skip-item-1"));
    fireEvent.click(screen.getByTestId("schedule-skip-BUSY"));
    fireEvent.click(await screen.findByTestId("schedule-skip-confirm-accept"));

    const notice = await screen.findByTestId("schedule-undo-notice");
    expect(notice).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("schedule-undo-action"));

    await waitFor(() => {
      expect(updateScheduleItem).toHaveBeenCalledWith("item-1", {
        status: "PLANNED",
      });
    });
  });

  it("shows no exercise list for an activity without a session", async () => {
    getScheduleToday.mockResolvedValue(day);

    render(<ScheduleTodayScreen />);

    await screen.findByTestId("schedule-today-list");

    expect(screen.queryByTestId("schedule-session-item-1")).toBeNull();
  });
});

describe("the dish of a meal", () => {
  const meal = {
    ...item,
    id: "meal-1",
    type: "MEAL" as const,
    titleKey: "schedule.item.meal.lunch",
    title: "Lunch",
    startTime: "12:30",
    metadata: {
      suggestion: {
        mealId: "meal-com-ga",
        name: "Cơm gà",
        calories: 650,
        protein: 38,
        source: "AIVO_CURATED",
      },
    },
  };
  const mealDay: ScheduleDayResponse = {
    ...day,
    items: [meal],
    energy: {
      targetCalories: 1900,
      consumedCalories: 450,
      burnedCalories: 180,
      remainingCalories: 1450,
    },
  };

  beforeEach(() => {
    getScheduleToday.mockReset();
    swapScheduleMeal.mockReset();
  });

  it("shows the suggested dish and the energy of the day", async () => {
    getScheduleToday.mockResolvedValue(mealDay);

    render(<ScheduleTodayScreen />);

    expect(await screen.findByText("Gợi ý: Cơm gà")).toBeInTheDocument();
    expect(screen.getByText("650 kcal · 38 g protein")).toBeInTheDocument();
    expect(
      screen.getByText("Đã ăn 450 / 1.900 kcal · còn 1.450 kcal"),
    ).toBeInTheDocument();
  });

  it("swaps the dish and marks an estimate", async () => {
    getScheduleToday.mockResolvedValue(mealDay);
    swapScheduleMeal.mockResolvedValue({
      item: {
        ...meal,
        metadata: {
          suggestion: {
            mealId: "ai-meal:1",
            name: "Gỏi cuốn",
            calories: 420,
            protein: 28,
            source: "AI_ESTIMATED",
          },
        },
      },
      conflicts: [],
      suggestion: null,
    });

    render(<ScheduleTodayScreen />);

    fireEvent.click(await screen.findByRole("button", { name: "Đổi món Cơm gà" }));

    expect(await screen.findByText("Gợi ý: Gỏi cuốn")).toBeInTheDocument();
    expect(swapScheduleMeal).toHaveBeenCalledWith("meal-1");
    expect(screen.getByText("Ước tính bởi AI")).toBeInTheDocument();
  });

  it("says when no other dish fits", async () => {
    getScheduleToday.mockResolvedValue(mealDay);
    swapScheduleMeal.mockRejectedValue(new Error("none"));

    render(<ScheduleTodayScreen />);

    fireEvent.click(await screen.findByRole("button", { name: "Đổi món Cơm gà" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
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
