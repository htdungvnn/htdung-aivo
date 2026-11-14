import { describe, expect, it } from "vitest";

import {
  calculateTrainingVolume,
  calculateWorkoutAnalytics,
  calculateWorkoutCompletion,
  confidenceForWorkouts,
  countPerDay,
  countPerWeek,
  loadOfSession,
} from "./workout";

/**
 * A session of the coach domain.
 */
function session(
  id: string,
  date: string,
  durationMinutes = 45,
  perceivedExertion: number | null = 7,
) {
  return {
    id,
    date,
    durationSeconds: durationMinutes * 60,
    perceivedExertion,
    validReps: 30,
    detectedReps: 34,
  };
}

describe("the completion of the planned sessions", () => {
  it("computes the completion", () => {
    expect(calculateWorkoutCompletion(4, 5)).toBeCloseTo(0.8);
  });

  it("returns null without a plan", () => {
    expect(calculateWorkoutCompletion(4, null)).toBeNull();
  });

  it("returns null when nothing was planned", () => {
    expect(calculateWorkoutCompletion(4, 0)).toBeNull();
  });

  it("never exceeds one", () => {
    expect(calculateWorkoutCompletion(6, 5)).toBe(1);
  });
});

describe("the training volume", () => {
  it("multiplies the sets, the repetitions and the load", () => {
    expect(calculateTrainingVolume(3, 10, 60)).toBe(1800);
  });

  it("is zero without a load", () => {
    expect(calculateTrainingVolume(3, 10, 0)).toBe(0);
  });

  it("is zero without a repetition", () => {
    expect(calculateTrainingVolume(3, 0, 60)).toBe(0);
  });
});

describe("the load of a session", () => {
  it("multiplies the minutes by the exertion", () => {
    expect(loadOfSession(session("a", "2026-11-01", 45, 7))).toBe(315);
  });

  it("is zero without an exertion", () => {
    expect(loadOfSession(session("a", "2026-11-01", 45, null))).toBe(0);
  });
});

describe("the sessions of a week", () => {
  it("counts the sessions of every week", () => {
    const points = countPerWeek([
      session("a", "2026-11-02"),
      session("b", "2026-11-04"),
      session("c", "2026-11-09"),
    ]);

    expect(points).toEqual([
      { timestamp: "2026-11-02", value: 2 },
      { timestamp: "2026-11-09", value: 1 },
    ]);
  });
});

describe("the load of a day", () => {
  it("adds the load of the sessions of a day", () => {
    const points = countPerDay(
      [
        session("a", "2026-11-02", 45, 7),
        session("b", "2026-11-02", 30, 6),
      ],
      loadOfSession,
    );

    expect(points).toEqual([{ timestamp: "2026-11-02", value: 495 }]);
  });
});

describe("the workout analytics", () => {
  it("adds the duration and the load of the sessions", () => {
    const workout = calculateWorkoutAnalytics({
      sessions: [
        session("a", "2026-11-02", 45, 7),
        session("b", "2026-11-04", 30, 6),
      ],
      plannedSessions: 4,
      previousCompletedSessions: 3,
      muscleLoad: [{ muscleGroup: "quadriceps", load: 300 }],
      expectedDays: 30,
    });

    expect(workout.completedSessions).toBe(2);
    expect(workout.durationMinutes).toBe(75);
    expect(workout.averageDurationMinutes).toBe(37.5);
    expect(workout.sessionLoad).toBe(495);
    expect(workout.completionRate).toBeCloseTo(0.5);
  });

  it("keeps the completion missing without a plan", () => {
    const workout = calculateWorkoutAnalytics({
      sessions: [session("a", "2026-11-02")],
      plannedSessions: null,
      previousCompletedSessions: null,
      muscleLoad: [],
      expectedDays: 30,
    });

    expect(workout.completionRate).toBeNull();
  });

  it("keeps the averages missing without a session", () => {
    const workout = calculateWorkoutAnalytics({
      sessions: [],
      plannedSessions: 4,
      previousCompletedSessions: 2,
      muscleLoad: [],
      expectedDays: 30,
    });

    expect(workout.completedSessions).toBe(0);
    expect(workout.averageDurationMinutes).toBeNull();
    expect(workout.durationMinutes).toBe(0);
  });

  it("compares the sessions with the previous period", () => {
    const workout = calculateWorkoutAnalytics({
      sessions: [session("a", "2026-11-02")],
      plannedSessions: null,
      previousCompletedSessions: 3,
      muscleLoad: [],
      expectedDays: 30,
    });

    expect(workout.frequencyTrend.direction).toBe("down");
    expect(workout.frequencyTrend.absoluteChange).toBe(-2);
  });

  it("sorts the muscle load from the heaviest to the lightest", () => {
    const workout = calculateWorkoutAnalytics({
      sessions: [],
      plannedSessions: null,
      previousCompletedSessions: null,
      muscleLoad: [
        { muscleGroup: "chest", load: 100 },
        { muscleGroup: "quadriceps", load: 300 },
      ],
      expectedDays: 30,
    });

    expect(workout.muscleLoad[0]!.muscleGroup).toBe("quadriceps");
  });
});

describe("the confidence of a workout analysis", () => {
  it("is high with many sessions", () => {
    expect(confidenceForWorkouts(4, 30)).toBe("high");
  });

  it("is medium with two sessions", () => {
    expect(confidenceForWorkouts(2, 30)).toBe("medium");
  });

  it("is low without a session", () => {
    expect(confidenceForWorkouts(0, 30)).toBe("low");
  });
});
