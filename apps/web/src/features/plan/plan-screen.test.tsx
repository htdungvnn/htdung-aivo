import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ScheduleItem } from "@aivo/types";

import { PlanScreen } from "./plan-screen";

const getScheduleToday = vi.fn();
const getScheduleWeek = vi.fn();
const getSchedulePreferences = vi.fn();
const createScheduleItem = vi.fn();
const updateScheduleItem = vi.fn();
const getMissions = vi.fn();
const getDiary = vi.fn();

vi.mock("@/src/features/schedule/api", () => ({
  createScheduleItem: (input: unknown) => createScheduleItem(input),
  getSchedulePreferences: () => getSchedulePreferences(),
  getScheduleToday: () => getScheduleToday(),
  getScheduleWeek: () => getScheduleWeek(),
  updateScheduleItem: (id: string, changes: unknown) =>
    updateScheduleItem(id, changes),
}));

vi.mock("@/src/features/missions/api", () => ({
  getMissions: () => getMissions(),
}));

vi.mock("@/src/features/nutrition/api", () => ({
  getDiary: () => getDiary(),
}));

const item = (overrides: Partial<ScheduleItem>): ScheduleItem => ({
  id: "item-1",
  userId: "user-1",
  date: "2026-11-24",
  type: "WORKOUT",
  titleKey: null,
  title: "Buổi tập sáng",
  description: null,
  startTime: "07:30",
  endTime: "08:00",
  durationMinutes: 30,
  priority: "NORMAL",
  status: "PLANNED",
  source: "AI",
  relatedEntityId: null,
  isLocked: false,
  reason: null,
  explanation: null,
  metadata: null,
  createdAt: "2026-11-24T00:00:00.000Z",
  updatedAt: "2026-11-24T00:00:00.000Z",
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();

  getScheduleToday.mockResolvedValue({
    date: "2026-11-24",
    weekday: 1,
    timezone: "Asia/Ho_Chi_Minh",
    items: [
      item({ id: "item-1" }),
      item({ id: "item-2", title: "Uống nước", type: "HYDRATION", status: "COMPLETED" }),
    ],
    summary: {
      totalItems: 2,
      completedItems: 1,
      missedItems: 0,
      remainingItems: 1,
      workoutMinutes: 30,
      caloriesBurned: 220,
    },
    conflicts: [
      {
        firstItemId: "item-1",
        secondItemId: "item-2",
        startTime: "18:00",
        endTime: "18:15",
      },
    ],
    energy: {
      targetCalories: 2200,
      consumedCalories: 1800,
      burnedCalories: 220,
      remainingCalories: 400,
    },
    updatedAt: "2026-11-24T00:00:00.000Z",
  });

  getScheduleWeek.mockResolvedValue({
    from: "2026-11-23",
    to: "2026-11-29",
    timezone: "Asia/Ho_Chi_Minh",
    days: [
      {
        date: "2026-11-23",
        weekday: 0,
        items: [item({ id: "w-1" })],
        summary: {
          totalItems: 1,
          completedItems: 1,
          missedItems: 0,
          remainingItems: 0,
          workoutMinutes: 30,
          caloriesBurned: 220,
        },
      },
    ],
    summary: {
      totalItems: 4,
      completedItems: 3,
      missedItems: 0,
      remainingItems: 1,
      workoutMinutes: 120,
      caloriesBurned: 800,
      workoutItems: 2,
      recoveryItems: 1,
    },
    conflicts: [],
    updatedAt: "2026-11-24T00:00:00.000Z",
  });

  getSchedulePreferences.mockResolvedValue({
    availability: [],
    preferredWorkoutTime: "MORNING",
    workoutDurationMinutes: 45,
    workoutsPerWeek: 4,
    preferredRestDay: 6,
    wakeUpTime: "06:30",
    sleepTime: "22:30",
    mealTimes: { breakfast: "07:00", lunch: "12:30", dinner: "19:00" },
    timezone: "Asia/Ho_Chi_Minh",
  });

  getMissions.mockResolvedValue({
    date: "2026-11-24",
    missions: [],
    progress: {
      date: "2026-11-24",
      earnedXp: 0,
      requiredXp: 100,
      totalAvailableXp: 100,
      goalCompleted: false,
      perfectDay: false,
      protected: false,
      completedMissionCount: 0,
      totalMissionCount: 0,
    },
    streak: {
      streak: {
        currentStreak: 5,
        longestStreak: 12,
        lastSuccessfulDate: "2026-11-23",
        streakFreezeCount: 0,
        totalSuccessfulDays: 40,
        totalPerfectDays: 8,
        lifetimeXp: 1200,
      },
      nextMilestone: null,
      reachedMilestones: [],
      level: {
        level: 2,
        title: "CONSISTENT",
        lifetimeXp: 1200,
        nextLevelXp: 2000,
      },
    },
    settled: false,
    updatedAt: "2026-11-24T00:00:00.000Z",
  });

  getDiary.mockResolvedValue({
    date: "2026-11-24",
    consumed: {
      calories: 1800,
      protein: 90,
      carbohydrates: 200,
      fat: 55,
      fiber: 25,
    },
    target: {
      calories: 2200,
      proteinGrams: 120,
      carbohydrateGrams: 240,
      fatGrams: 70,
      fiberGrams: 30,
      effectiveDate: "2026-11-24",
    },
    remaining: null,
    meals: [],
    expectedSlot: "LUNCH",
    remainingSlots: ["DINNER"],
    plan: null,
    recentFoods: [],
  });
});

describe("the Plan workspace", () => {
  it("shows the metrics of the day from the server", async () => {
    render(<PlanScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("plan-metric-progress")).toHaveTextContent(
        "1 / 2",
      );
    });

    expect(screen.getByTestId("plan-metric-energy")).toHaveTextContent(
      "1.800 / 2.200 kcal",
    );
    expect(screen.getByTestId("plan-metric-active-minutes")).toHaveTextContent(
      "30 phút",
    );
    expect(screen.getByTestId("plan-metric-discipline")).toHaveTextContent(
      "5 ngày liên tục",
    );
  });

  it("shows the conflict the engine found", async () => {
    render(<PlanScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("plan-conflicts")).toBeInTheDocument();
    });

    expect(screen.getByTestId("plan-conflicts")).toHaveTextContent(
      "(18:00 – 18:15)",
    );
  });

  it("lists the activities of the day and filters them", async () => {
    render(<PlanScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("plan-timeline-item-item-1")).toBeInTheDocument();
    });

    expect(screen.getByTestId("plan-timeline-item-item-2")).toBeInTheDocument();

    await userEvent.click(screen.getByTestId("plan-timeline-filter-todo"));

    expect(screen.queryByTestId("plan-timeline-item-item-2")).toBeNull();
    expect(screen.getByTestId("plan-timeline-item-item-1")).toBeInTheDocument();
  });

  it("marks an activity as done through the server", async () => {
    updateScheduleItem.mockResolvedValue({
      item: item({ id: "item-1", status: "COMPLETED" }),
      conflicts: [],
      suggestion: null,
    });

    render(<PlanScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("plan-timeline-complete-item-1")).toBeInTheDocument();
    });

    await userEvent.click(screen.getByTestId("plan-timeline-complete-item-1"));

    await waitFor(() => {
      expect(updateScheduleItem).toHaveBeenCalledWith("item-1", {
        status: "COMPLETED",
      });
    });
  });

  it("adds an activity of the user to the day", async () => {
    createScheduleItem.mockResolvedValue({
      item: item({ id: "item-3", title: "Đi bộ" }),
      conflicts: [],
      suggestion: null,
    });

    render(<PlanScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("plan-quick-add-name")).toBeInTheDocument();
    });

    await userEvent.type(screen.getByTestId("plan-quick-add-name"), "Đi bộ");
    await userEvent.click(screen.getByTestId("plan-quick-add-submit"));

    await waitFor(() => {
      expect(createScheduleItem).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Đi bộ", date: "2026-11-24" }),
      );
    });
  });

  it("shows the totals of the week and the nutrition of the day", async () => {
    render(<PlanScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("plan-week-items")).toHaveTextContent("4");
    });

    expect(screen.getByTestId("plan-week-workouts")).toHaveTextContent("2");
    expect(screen.getByTestId("plan-nutrition-energy")).toHaveTextContent(
      "1.800",
    );
    expect(screen.getByTestId("plan-preferences-workout-time")).toHaveTextContent(
      "Buổi sáng",
    );
  });
});
