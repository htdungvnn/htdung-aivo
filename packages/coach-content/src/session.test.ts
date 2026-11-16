import { describe, expect, it } from "vitest";

import type { ExerciseSessionMetric, WorkoutSession } from "@aivo/types";

import {
  sessionExerciseView,
  sessionView,
  sessionViews,
  sortFormIssues,
  validRepRate,
} from "./index";

const squat: ExerciseSessionMetric = {
  exerciseId: "SQUAT",
  sets: 3,
  targetReps: 10,
  detectedReps: 12,
  validReps: 10,
  averageRepDurationMs: 2500,
  averageRangeOfMotion: { minimumAngle: 82, maximumAngle: 165 },
  formIssues: [
    { ruleId: "squat_heel_lift", count: 2 },
    { ruleId: "squat_excessive_lean", count: 5 },
  ],
};

const plank: ExerciseSessionMetric = {
  exerciseId: "PLANK",
  sets: 2,
  targetReps: null,
  detectedReps: 0,
  validReps: 0,
  averageRepDurationMs: null,
  averageRangeOfMotion: { minimumAngle: null, maximumAngle: null },
  formIssues: [],
};

const session: WorkoutSession = {
  id: "session-1",
  userId: "user-1",
  sessionId: "session-1",
  startedAt: "2026-11-13T02:00:00.000Z",
  completedAt: "2026-11-13T02:30:00.000Z",
  durationSeconds: 1800,
  perceivedExertion: 7,
  processingMode: "offline_mediapipe",
  devicePlatform: "ios",
  exercises: [squat, plank],
  summary: {
    totalReps: 12,
    validReps: 10,
    durationSeconds: 1800,
    completionRate: 0.83,
    exerciseCount: 2,
  },
  createdAt: "2026-11-13T02:31:00.000Z",
};

describe("validRepRate", () => {
  it("computes the share of the valid repetitions", () => {
    expect(validRepRate(10, 12)).toBe(0.83);
  });

  it("is missing when no repetition was detected", () => {
    expect(validRepRate(0, 0)).toBeNull();
  });

  it("is one when every repetition was valid", () => {
    expect(validRepRate(12, 12)).toBe(1);
  });
});

describe("sortFormIssues", () => {
  it("puts the most frequent issue first", () => {
    expect(
      sortFormIssues([
        { ruleId: "a", count: 1 },
        { ruleId: "b", count: 4 },
      ])[0]?.ruleId,
    ).toBe("b");
  });

  it("keeps the order stable when the counts are equal", () => {
    expect(
      sortFormIssues([
        { ruleId: "b", count: 2 },
        { ruleId: "a", count: 2 },
      ]).map((issue) => issue.ruleId),
    ).toEqual(["a", "b"]);
  });
});

describe("sessionExerciseView", () => {
  it("reads the range of motion of the exercise", () => {
    const view = sessionExerciseView(squat);

    expect(view.minimumAngle).toBe(82);
    expect(view.maximumAngle).toBe(165);
  });

  it("computes the share of the valid repetitions", () => {
    expect(sessionExerciseView(squat).validRepRate).toBe(0.83);
  });

  it("keeps the form issues most frequent first", () => {
    expect(sessionExerciseView(squat).formIssues[0]?.ruleId).toBe(
      "squat_excessive_lean",
    );
  });
});

describe("sessionView", () => {
  it("keeps the totals of the summary the server derived", () => {
    const view = sessionView(session);

    expect(view.totalReps).toBe(12);
    expect(view.validReps).toBe(10);
    expect(view.completionRate).toBe(0.83);
    expect(view.exerciseCount).toBe(2);
  });

  it("rounds the duration to whole minutes", () => {
    expect(sessionView(session).durationMinutes).toBe(30);
  });

  it("counts the form issues of the session", () => {
    expect(sessionView(session).formIssueCount).toBe(7);
  });

  it("keeps the perceived exertion of the session", () => {
    expect(sessionView(session).perceivedExertion).toBe(7);
  });
});

describe("sessionViews", () => {
  it("puts the most recent session first", () => {
    const older: WorkoutSession = {
      ...session,
      id: "session-0",
      completedAt: "2026-11-12T02:30:00.000Z",
    };

    expect(
      sessionViews([older, session]).map((view) => view.id),
    ).toEqual(["session-1", "session-0"]);
  });
});
