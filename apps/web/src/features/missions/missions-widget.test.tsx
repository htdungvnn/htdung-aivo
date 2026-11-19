import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DailyMissionsResponse } from "@aivo/types";

import { MissionsWidget } from "./missions-widget";

const getMissions = vi.fn();
const completeMission = vi.fn();

vi.mock("./api", () => ({
  getMissions: () => getMissions(),
  completeMission: (id: string) => completeMission(id),
}));

const missions: DailyMissionsResponse = {
  date: "2026-11-14",
  missions: [
    {
      id: "user-1:2026-11-14:MORNING_CHECK_IN",
      date: "2026-11-14",
      kind: "MORNING_CHECK_IN",
      type: "HABIT",
      target: 1,
      currentValue: 0,
      unit: "COUNT",
      difficulty: "EASY",
      xpReward: 10,
      status: "PENDING",
      source: "SYSTEM",
      manual: true,
      completedAt: null,
    },
    {
      id: "user-1:2026-11-14:LOG_ALL_MEALS",
      date: "2026-11-14",
      kind: "LOG_ALL_MEALS",
      type: "NUTRITION",
      target: 3,
      currentValue: 3,
      unit: "COUNT",
      difficulty: "MEDIUM",
      xpReward: 20,
      status: "COMPLETED",
      source: "PLAN",
      manual: false,
      completedAt: "2026-11-14T08:00:00.000Z",
    },
  ],
  progress: {
    date: "2026-11-14",
    earnedXp: 20,
    requiredXp: 30,
    totalAvailableXp: 30,
    goalCompleted: false,
    perfectDay: false,
    protected: false,
    completedMissionCount: 1,
    totalMissionCount: 2,
  },
  streak: {
    streak: {
      currentStreak: 12,
      longestStreak: 21,
      lastSuccessfulDate: "2026-11-13",
      streakFreezeCount: 1,
      totalSuccessfulDays: 30,
      totalPerfectDays: 4,
      lifetimeXp: 3200,
    },
    nextMilestone: { days: 30, reached: false },
    reachedMilestones: [{ days: 3, reached: true }],
    level: {
      level: 10,
      title: "ACTIVE",
      lifetimeXp: 3200,
      nextLevelXp: 6000,
    },
  },
  settled: false,
  updatedAt: "2026-11-14T04:00:00.000Z",
};

describe("the missions widget", () => {
  beforeEach(() => {
    getMissions.mockReset();
    completeMission.mockReset();
    getMissions.mockResolvedValue(missions);
  });

  it("links an automatic mission to the screen that records its data", async () => {
    getMissions.mockResolvedValue({
      ...missions,
      missions: [
        {
          ...missions.missions[1]!,
          status: "PENDING",
          currentValue: 1,
          completedAt: null,
        },
        { ...missions.missions[0]!, manual: false, kind: "STEPS", id: "s" },
      ],
    });

    render(<MissionsWidget />);

    const link = await screen.findByTestId("missions-action-LOG_ALL_MEALS");

    expect(link).toHaveAttribute("href", "/plan/nutrition/log");
    expect(link).toHaveAccessibleName("Ghi bữa ăn: Ghi đủ 3 bữa");
    expect(screen.queryByTestId("missions-action-STEPS")).toBeNull();
  });

  it("shows the streak and the progress of the day", async () => {
    render(<MissionsWidget />);

    await waitFor(() => {
      expect(screen.getByTestId("missions-streak")).toHaveTextContent("12");
    });

    expect(screen.getByTestId("missions-goal-progress")).toHaveTextContent(
      "20 / 30 XP",
    );
  });

  it("shows one segment per mission", async () => {
    render(<MissionsWidget />);

    await waitFor(() => {
      expect(screen.getByTestId("missions-segments")).toBeInTheDocument();
    });

    expect(
      screen.getByTestId("missions-segments").children,
    ).toHaveLength(missions.missions.length);
  });

  it("shows the missions of the day", async () => {
    render(<MissionsWidget />);

    await waitFor(() => {
      expect(screen.getByTestId("missions-list")).toBeInTheDocument();
    });

    expect(screen.getByText("Check-in buổi sáng")).toBeInTheDocument();
    expect(screen.getByText("Ghi đủ 3 bữa")).toBeInTheDocument();
  });

  it("offers the completion only for a mission the user can complete", async () => {
    render(<MissionsWidget />);

    await waitFor(() => {
      expect(screen.getByTestId("missions-list")).toBeInTheDocument();
    });

    expect(
      screen.getByTestId("missions-complete-MORNING_CHECK_IN"),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("missions-complete-LOG_ALL_MEALS"),
    ).not.toBeInTheDocument();
  });

  it("completes a mission when the user asks for it", async () => {
    completeMission.mockResolvedValue({
      ...missions.missions[0]!,
      status: "COMPLETED",
      currentValue: 1,
      completedAt: "2026-11-14T09:00:00.000Z",
    });

    render(<MissionsWidget />);

    await waitFor(() => {
      expect(
        screen.getByTestId("missions-complete-MORNING_CHECK_IN"),
      ).toBeInTheDocument();
    });

    await userEvent.click(
      screen.getByTestId("missions-complete-MORNING_CHECK_IN"),
    );

    await waitFor(() => {
      expect(completeMission).toHaveBeenCalledWith(
        "user-1:2026-11-14:MORNING_CHECK_IN",
      );
    });
  });

  it("shows a retry when the missions could not be loaded", async () => {
    getMissions.mockRejectedValue(new Error("The missions could not be loaded"));

    render(<MissionsWidget />);

    await waitFor(() => {
      expect(screen.getByTestId("missions-widget")).toBeInTheDocument();
    });

    expect(screen.getByText("Thử lại")).toBeInTheDocument();
  });
});
