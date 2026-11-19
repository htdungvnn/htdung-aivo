import { describe, expect, it } from "vitest";

import {
  buildStreakCalendar,
  dailyGoalGap,
  DAILY_GOAL_SHARE,
  EMPTY_STREAK,
  evaluateMissions,
  FREEZE_EVERY_SUCCESSFUL_DAYS,
  generateMissions,
  levelForXp,
  MISSION_BUDGET,
  MISSION_XP,
  settleDay,
  streakMilestones,
  summarizeProgress,
  type MissionGenerationInput,
  type MissionObservationInput,
  type StreakState,
} from "./missions";

/**
 * The inputs of the generation of a day.
 */
function generation(
  overrides: Partial<MissionGenerationInput> = {},
): MissionGenerationInput {
  return {
    date: "2026-11-14",
    hasPlan: true,
    goal: "LOSE_FAT",
    trainingDaysPerWeek: 3,
    sessionMinutes: 30,
    dailySteps: 6000,
    proteinTargetGrams: 120,
    calorieTarget: 1800,
    stepsTracked: true,
    restDay: false,
    experience: "REGULAR",
    ...overrides,
  };
}

/**
 * The data a day recorded.
 */
function observation(
  overrides: Partial<MissionObservationInput> = {},
): MissionObservationInput {
  return {
    loggedMeals: 0,
    proteinGrams: null,
    calories: null,
    workoutMinutes: null,
    workoutSessions: null,
    steps: null,
    weightRecorded: false,
    manualCompletions: [],
    ...overrides,
  };
}

/**
 * A state of the streak.
 */
function streak(overrides: Partial<StreakState> = {}): StreakState {
  return { ...EMPTY_STREAK, ...overrides };
}

/**
 * A mission used by the settlement tests.
 */
function missionFixture() {
  return {
    id: "user-1:2026-11-14:MORNING_CHECK_IN",
    date: "2026-11-14",
    kind: "MORNING_CHECK_IN" as const,
    type: "HABIT" as const,
    target: 1,
    currentValue: 0,
    unit: "COUNT" as const,
    difficulty: "EASY" as const,
    xpReward: 10,
    status: "PENDING" as const,
    source: "SYSTEM" as const,
    manual: true,
    completedAt: null,
  };
}

describe("the generation of the missions", () => {
  it("produces no mission for a user without a plan", () => {
    expect(generateMissions("user-1", generation({ hasPlan: false }))).toEqual([]);
  });

  it("cuts the missions to the budget of the user", () => {
    const missions = generateMissions(
      "user-1",
      generation({ experience: "BEGINNER" }),
    );

    expect(missions.length).toBeLessThanOrEqual(MISSION_BUDGET.BEGINNER);
  });

  it("keeps the habits of the day before the optional missions", () => {
    const missions = generateMissions(
      "user-1",
      generation({ experience: "BEGINNER" }),
    );

    expect(missions[0]?.kind).toBe("MORNING_CHECK_IN");
  });

  it("produces the same missions for the same day", () => {
    const first = generateMissions("user-1", generation());
    const second = generateMissions("user-1", generation());

    expect(first.map((mission) => mission.id)).toEqual(
      second.map((mission) => mission.id),
    );
  });

  it("awards the XP of the difficulty", () => {
    const missions = generateMissions("user-1", generation());

    for (const mission of missions) {
      expect(mission.xpReward).toBe(MISSION_XP[mission.difficulty]);
    }
  });

  it("replaces the workout with the recovery missions on a rest day", () => {
    const missions = generateMissions("user-1", generation({ restDay: true }));

    expect(
      missions.some(
        (mission) =>
          mission.kind === "WORKOUT_MINUTES" ||
          mission.kind === "WORKOUT_COMPLETE",
      ),
    ).toBe(false);

    expect(missions.some((mission) => mission.kind === "MOBILITY")).toBe(true);
  });

  it("produces no step mission when the plan has no step target", () => {
    const missions = generateMissions(
      "user-1",
      generation({ dailySteps: null }),
    );

    expect(missions.some((mission) => mission.kind === "STEPS")).toBe(false);
  });

  it("produces no step mission when no source of steps is connected", () => {
    const missions = generateMissions(
      "user-1",
      generation({ stepsTracked: false }),
    );

    expect(missions.some((mission) => mission.kind === "STEPS")).toBe(false);
  });
});

describe("the evaluation of the missions", () => {
  it("completes the meal mission when the meals were logged", () => {
    const missions = generateMissions("user-1", generation());
    const evaluated = evaluateMissions(
      missions,
      observation({ loggedMeals: 3 }),
    );

    const meal = evaluated.find(
      (mission) => mission.kind === "LOG_ALL_MEALS",
    );

    expect(meal?.status).toBe("COMPLETED");
  });

  it("keeps a mission pending when the data does not exist", () => {
    const missions = generateMissions("user-1", generation());
    const evaluated = evaluateMissions(missions, observation());

    const protein = evaluated.find(
      (mission) => mission.kind === "PROTEIN_TARGET",
    );

    expect(protein?.status).toBe("PENDING");
  });

  it("marks a mission in progress when the value is below the target", () => {
    const missions = generateMissions("user-1", generation());
    const evaluated = evaluateMissions(
      missions,
      observation({ proteinGrams: 40 }),
    );

    const protein = evaluated.find(
      (mission) => mission.kind === "PROTEIN_TARGET",
    );

    expect(protein?.status).toBe("IN_PROGRESS");
  });

  it("never completes a verified mission by hand", () => {
    const missions = generateMissions("user-1", generation());
    const evaluated = evaluateMissions(
      missions,
      observation({ manualCompletions: ["LOG_ALL_MEALS"] }),
    );

    const meal = evaluated.find(
      (mission) => mission.kind === "LOG_ALL_MEALS",
    );

    expect(meal?.status).not.toBe("COMPLETED");
  });
});

describe("the daily goal", () => {
  it("asks for a share of the XP of the day, never for every mission", () => {
    const missions = generateMissions("user-1", generation());
    const progress = summarizeProgress("2026-11-14", missions);

    expect(progress.requiredXp).toBeLessThan(progress.totalAvailableXp);
    expect(progress.requiredXp / progress.totalAvailableXp).toBeLessThan(
      DAILY_GOAL_SHARE + 0.01,
    );
  });

  it("reaches the goal without every mission", () => {
    const missions = generateMissions("user-1", generation());
    const half = Math.ceil(missions.length / 2);

    const evaluated = missions.map((mission, index) => ({
      ...mission,
      status: index < half ? ("COMPLETED" as const) : ("PENDING" as const),
    }));

    const progress = summarizeProgress("2026-11-14", evaluated);

    expect(progress.goalCompleted).toBe(true);
    expect(progress.completedMissionCount).toBeLessThan(
      progress.totalMissionCount,
    );
  });

  it("awards the bonus of the daily goal", () => {
    const missions = generateMissions("user-1", generation()).map(
      (mission) => ({ ...mission, status: "COMPLETED" as const }),
    );

    const progress = summarizeProgress("2026-11-14", missions);

    expect(progress.earnedXp).toBeGreaterThan(progress.totalAvailableXp);
  });

  it("marks a perfect day when every mission was completed", () => {
    const missions = generateMissions("user-1", generation()).map(
      (mission) => ({ ...mission, status: "COMPLETED" as const }),
    );

    const progress = summarizeProgress("2026-11-14", missions);

    expect(progress.perfectDay).toBe(true);
  });

  it("has no goal for a day without missions", () => {
    const progress = summarizeProgress("2026-11-14", []);

    expect(progress.requiredXp).toBe(0);
    expect(progress.goalCompleted).toBe(false);
  });
});

describe("the settlement of a day", () => {
  it("grows the streak when the goal was reached", () => {
    const progress = summarizeProgress("2026-11-14", [
      { ...missionFixture(), status: "COMPLETED" },
    ]);

    const result = settleDay(streak({ currentStreak: 4 }), progress);

    expect(result.state.currentStreak).toBe(5);
    expect(result.outcome.state).toBe("COMPLETED");
  });

  it("keeps the longest streak", () => {
    const progress = summarizeProgress("2026-11-14", [
      { ...missionFixture(), status: "COMPLETED" },
    ]);

    const result = settleDay(
      streak({ currentStreak: 4, longestStreak: 4 }),
      progress,
    );

    expect(result.state.longestStreak).toBe(5);
  });

  it("resets the streak when the goal was missed", () => {
    const progress = summarizeProgress("2026-11-14", [
      { ...missionFixture(), status: "PENDING" },
    ]);

    const result = settleDay(streak({ currentStreak: 6 }), progress);

    expect(result.state.currentStreak).toBe(0);
    expect(result.outcome.state).toBe("MISSED");
  });

  it("protects the streak with a freeze", () => {
    const progress = summarizeProgress("2026-11-14", [
      { ...missionFixture(), status: "PENDING" },
    ]);

    const result = settleDay(
      streak({ currentStreak: 6, streakFreezeCount: 1 }),
      progress,
    );

    expect(result.state.currentStreak).toBe(6);
    expect(result.state.streakFreezeCount).toBe(0);
    expect(result.outcome.state).toBe("PROTECTED");
  });

  it("grants a freeze every seven successful days", () => {
    const progress = summarizeProgress("2026-11-14", [
      { ...missionFixture(), status: "COMPLETED" },
    ]);

    const result = settleDay(
      streak({ totalSuccessfulDays: FREEZE_EVERY_SUCCESSFUL_DAYS - 1 }),
      progress,
    );

    expect(result.state.streakFreezeCount).toBe(1);
    expect(result.outcome.freezeGranted).toBe(true);
  });

  it("never holds more than two freezes", () => {
    const progress = summarizeProgress("2026-11-14", [
      { ...missionFixture(), status: "COMPLETED" },
    ]);

    const result = settleDay(
      streak({ totalSuccessfulDays: 7, streakFreezeCount: 2 }),
      progress,
    );

    expect(result.state.streakFreezeCount).toBe(2);
  });

  it("does not break the streak on a day without missions", () => {
    const result = settleDay(streak({ currentStreak: 3 }), {
      ...summarizeProgress("2026-11-14", []),
    });

    expect(result.state.currentStreak).toBe(3);
    expect(result.outcome.state).toBe("PENDING");
  });

  it("adds the earned XP to the lifetime XP", () => {
    const progress = summarizeProgress("2026-11-14", [
      { ...missionFixture(), status: "COMPLETED" },
    ]);

    const result = settleDay(streak({ lifetimeXp: 100 }), progress);

    expect(result.state.lifetimeXp).toBeGreaterThan(100);
  });
});

describe("the levels", () => {
  it("starts at the first level", () => {
    expect(levelForXp(0).level).toBe(1);
  });

  it("grows with the lifetime XP", () => {
    expect(levelForXp(6000).level).toBe(20);
  });

  it("never resets", () => {
    expect(levelForXp(30_000).level).toBe(50);
  });

  it("reports the XP of the next level", () => {
    expect(levelForXp(0).nextLevelXp).toBe(500);
  });
});

describe("the milestones of the streak", () => {
  it("reports the next milestone", () => {
    const result = streakMilestones(5);

    expect(result.nextMilestone?.days).toBe(7);
  });

  it("reports the reached milestones", () => {
    const result = streakMilestones(30);

    expect(
      result.reachedMilestones.map((milestone) => milestone.days),
    ).toEqual([3, 7, 14, 30]);
  });
});

describe("the calendar of the streak", () => {
  it("marks a future day as future", () => {
    const days = buildStreakCalendar(
      ["2026-11-13", "2026-11-14"],
      new Map(),
      "2026-11-13",
    );

    expect(days[1]?.state).toBe("FUTURE");
  });

  it("marks a day without missions as pending", () => {
    const days = buildStreakCalendar(
      ["2026-11-13"],
      new Map(),
      "2026-11-14",
    );

    expect(days[0]?.state).toBe("PENDING");
  });

  it("marks a day that reached the goal as completed", () => {
    const progress = new Map([
      [
        "2026-11-13",
        {
          date: "2026-11-13",
          earnedXp: 60,
          requiredXp: 40,
          totalAvailableXp: 80,
          goalCompleted: true,
          perfectDay: false,
          protected: false,
          completedMissionCount: 3,
          totalMissionCount: 4,
        },
      ],
    ]);

    const days = buildStreakCalendar(["2026-11-13"], progress, "2026-11-14");

    expect(days[0]?.state).toBe("COMPLETED");
  });
});

describe("the gap to the daily goal", () => {
  function mission(xpReward: number, completed = false) {
    return {
      ...missionFixture(),
      id: `m-${xpReward}-${Math.random()}`,
      xpReward,
      status: completed ? ("COMPLETED" as const) : ("PENDING" as const),
    };
  }

  it("counts the XP left instead of every pending mission", () => {
    // 10 + 20 + 10 + 20 = 60 XP, the goal asks for 30.
    const missions = [mission(10), mission(20), mission(10), mission(20)];
    const progress = summarizeProgress("2026-11-14", missions);

    expect(progress.requiredXp).toBe(30);
    expect(dailyGoalGap(missions, progress.requiredXp)).toEqual({
      remainingXp: 30,
      missionsNeeded: 2,
    });
  });

  it("subtracts the XP already earned", () => {
    const missions = [mission(10, true), mission(20), mission(10), mission(20)];

    expect(dailyGoalGap(missions, 30)).toEqual({
      remainingXp: 20,
      missionsNeeded: 1,
    });
  });

  it("is closed once the goal is reached", () => {
    const missions = [mission(20, true), mission(20, true), mission(10)];

    expect(dailyGoalGap(missions, 30)).toEqual({
      remainingXp: 0,
      missionsNeeded: 0,
    });
  });

  it("reports no mission count when the pending missions cannot cover the gap", () => {
    expect(dailyGoalGap([mission(10)], 30)).toEqual({
      remainingXp: 30,
      missionsNeeded: null,
    });
  });
});
