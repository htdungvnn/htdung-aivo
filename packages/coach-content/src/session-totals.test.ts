import { describe, expect, it } from "vitest";

import { sessionViews, type SessionView } from "./session";
import {
  sessionQualityTrend,
  sessionsByExercise,
  sessionTotals,
} from "./session-totals";

function session(overrides: Partial<SessionView> = {}): SessionView {
  return {
    id: "session-1",
    sessionId: "session-1",
    startedAt: "2026-11-13T02:00:00.000Z",
    completedAt: "2026-11-13T02:30:00.000Z",
    durationSeconds: 1800,
    durationMinutes: 30,
    perceivedExertion: 7,
    devicePlatform: "ios",
    exercises: [],
    totalReps: 34,
    validReps: 31,
    validRepRate: 0.91,
    exerciseCount: 1,
    completionRate: 0.91,
    formIssueCount: 0,
    ...overrides,
  };
}

describe("the totals of the sessions", () => {
  it("has no share without a repetition", () => {
    const totals = sessionTotals([]);

    expect(totals.sessionCount).toBe(0);
    expect(totals.validRepRate).toBeNull();
    expect(totals.averageCompletionRate).toBeNull();
  });

  it("sums the sessions", () => {
    const totals = sessionTotals([
      session(),
      session({
        id: "session-2",
        totalReps: 6,
        validReps: 6,
        durationMinutes: 10,
        formIssueCount: 1,
        completionRate: 1,
      }),
    ]);

    expect(totals.sessionCount).toBe(2);
    expect(totals.totalReps).toBe(40);
    expect(totals.validReps).toBe(37);
    expect(totals.totalMinutes).toBe(40);
    expect(totals.formIssueCount).toBe(1);
    expect(totals.validRepRate).toBe(0.93);
    expect(totals.averageCompletionRate).toBe(0.96);
  });

  it("groups the sessions by exercise, the most trained first", () => {
    const groups = sessionsByExercise([
      session({
        exercises: [
          {
            exerciseId: "SQUAT",
            sets: 4,
            targetReps: 10,
            detectedReps: 10,
            validReps: 9,
            validRepRate: 0.9,
            averageRepDurationMs: 2000,
            minimumAngle: 100,
            maximumAngle: 160,
            formIssues: [],
          },
        ],
      }),
      session({
        id: "session-2",
        exercises: [
          {
            exerciseId: "PLANK",
            sets: 3,
            targetReps: null,
            detectedReps: 0,
            validReps: 0,
            validRepRate: null,
            averageRepDurationMs: null,
            minimumAngle: null,
            maximumAngle: null,
            formIssues: [],
          },
        ],
      }),
    ]);

    // The two exercises were trained the same number of times, so the order
    // falls back to the name of the exercise.
    expect(groups).toEqual([
      { exerciseId: "PLANK", sessionCount: 1 },
      { exerciseId: "SQUAT", sessionCount: 1 },
    ]);
  });

  it("orders the trend from the oldest session to the newest", () => {
    const trend = sessionQualityTrend([
      session({ completedAt: "2026-11-20T02:30:00.000Z", completionRate: 0.8 }),
      session({ completedAt: "2026-11-13T02:30:00.000Z", completionRate: 0.9 }),
    ]);

    expect(trend).toEqual([
      { date: "2026-11-13", value: 0.9 },
      { date: "2026-11-20", value: 0.8 },
    ]);
  });

  it("reads the trend of the sessions the server sent", () => {
    const sessions = sessionViews([]);
    const trend = sessionQualityTrend(sessions);

    expect(trend).toEqual([]);
  });
});
