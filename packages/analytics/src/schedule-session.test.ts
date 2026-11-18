import { describe, expect, it } from "vitest";

import type { SchedulePreferences } from "@aivo/types";

import {
  buildDayPlan,
  summarizeScheduleDay,
  type ScheduleDayInput,
} from "./schedule";
import { SESSION_EXERCISES, type SessionPlan } from "./workout-plan";

/**
 * The sessions of the schedule carry their exercises and their calories.
 */

function preferences(): SchedulePreferences {
  return {
    availability: [
      [{ start: "18:00", end: "21:00" }],
      [{ start: "18:30", end: "21:00" }],
      [{ start: "18:00", end: "21:00" }],
      [{ start: "18:00", end: "21:00" }],
      [{ start: "18:00", end: "22:00" }],
      [{ start: "08:00", end: "12:00" }],
      [{ start: "09:00", end: "11:00" }],
    ],
    preferredWorkoutTime: "EVENING",
    workoutDurationMinutes: 45,
    workoutsPerWeek: 4,
    preferredRestDay: 3,
    wakeUpTime: "07:00",
    sleepTime: "23:00",
    mealTimes: { breakfast: "07:30", lunch: "12:30", dinner: "20:00" },
    timezone: "Asia/Ho_Chi_Minh",
  };
}

function dayInput(overrides: Partial<ScheduleDayInput> = {}): ScheduleDayInput {
  return {
    userId: "user-1",
    date: "2026-11-16",
    weekday: 0,
    preferences: preferences(),
    trainingDays: [0, 1, 2, 4],
    recovery: "GOOD",
    existingItems: [],
    weightKg: 70,
    ...overrides,
  };
}

function workoutOf(input: ScheduleDayInput) {
  const workout = buildDayPlan(input).find((item) => item.type === "WORKOUT");
  expect(workout).toBeDefined();
  return workout!;
}

describe("the session of a training day", () => {
  it("lists the exercises of the session, filling its duration", () => {
    const workout = workoutOf(dayInput());
    const session = workout.metadata?.["session"] as SessionPlan;

    const minutes =
      (session.warmUp?.minutes ?? 0) +
      session.exercises.reduce((sum, block) => sum + block.minutes, 0);

    expect(session.exercises.length).toBeGreaterThan(0);
    expect(minutes).toBe(workout.durationMinutes);
  });

  it("rotates the focus over the training days of the week", () => {
    const first = workoutOf(dayInput({ weekday: 0, date: "2026-11-16" }));
    const second = workoutOf(dayInput({ weekday: 1, date: "2026-11-17" }));

    expect((first.metadata?.["session"] as SessionPlan).focus).toBe("LOWER_BODY");
    expect((second.metadata?.["session"] as SessionPlan).focus).toBe("UPPER_BODY");
  });

  it("estimates the calories of the session from the weight", () => {
    const workout = workoutOf(dayInput());

    expect(workout.metadata?.["caloriesBurned"]).toEqual(expect.any(Number));
    expect(workout.metadata?.["caloriesBurned"] as number).toBeGreaterThan(0);
  });

  it("never guesses the calories without a weight", () => {
    const workout = workoutOf(dayInput({ weightKg: null }));

    expect(workout.metadata?.["caloriesBurned"]).toBeNull();
  });

  it("avoids a sore muscle group", () => {
    const workout = workoutOf(dayInput({ avoidFamilies: ["LOWER_BODY"] }));
    const session = workout.metadata?.["session"] as SessionPlan;

    for (const block of session.exercises) {
      expect(SESSION_EXERCISES[block.exerciseId].families).not.toContain("LOWER_BODY");
    }
  });
});

describe("the calories of a day", () => {
  it("adds the calories of the activities still to do or done", () => {
    const plan = buildDayPlan(dayInput());
    const workout = plan.find((item) => item.type === "WORKOUT")!;

    expect(summarizeScheduleDay(plan).caloriesBurned).toBe(
      workout.metadata?.["caloriesBurned"],
    );
  });

  it("drops a skipped session from the calories of the day", () => {
    const plan = buildDayPlan(dayInput()).map((item) =>
      item.type === "WORKOUT" ? { ...item, status: "SKIPPED" as const } : item,
    );

    expect(summarizeScheduleDay(plan).caloriesBurned).toBe(0);
  });

  it("is unknown when no activity knows its calories", () => {
    const plan = buildDayPlan(dayInput({ weightKg: null }));

    expect(summarizeScheduleDay(plan).caloriesBurned).toBeNull();
  });

  it("counts the recovery session of a rest day", () => {
    const plan = buildDayPlan(dayInput({ weekday: 3, date: "2026-11-19" }));

    expect(plan.some((item) => item.type === "RECOVERY")).toBe(true);
    expect(summarizeScheduleDay(plan).caloriesBurned).toBeGreaterThan(0);
  });
});
