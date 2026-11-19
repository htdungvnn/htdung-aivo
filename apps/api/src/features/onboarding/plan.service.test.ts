import type { OnboardingProfile } from "@aivo/types";
import { describe, expect, it } from "vitest";

import { PlanService } from "./plan.service";

const service = new PlanService();
const generatedAt = new Date("2026-01-01T00:00:00.000Z");

const completeProfile: OnboardingProfile = {
  primaryGoal: "MAINTAIN_HEALTH",
  age: 30,
  physiologicalProfile: "FEMALE",
  units: "METRIC",
  heightCm: 165,
  weightKg: 60,
  activityLevel: "LIGHTLY_ACTIVE",
  trainingExperience: "BEGINNER",
  workoutDaysPerWeek: 3,
  workoutDurationMinutes: 45,
};

describe("PlanService", () => {
  it("produces nutrition targets when the energy model has every input", () => {
    const plan = service.generate(completeProfile, generatedAt);

    expect(plan.nutrition).not.toBeNull();
    expect(plan.nutrition?.dailyCalories).toBeGreaterThan(1200);
  });

  it("computes the nutrition on its own exactly as the whole plan does", () => {
    expect(service.nutrition(completeProfile)).toEqual(
      service.generate(completeProfile, generatedAt).nutrition,
    );

    const { age: _age, ...withoutAge } = completeProfile;
    expect(service.nutrition(withoutAge)).toBeNull();
  });

  it("does not produce nutrition targets without the physiological profile", () => {
    const { physiologicalProfile: _ignored, ...withoutProfile } =
      completeProfile;

    const plan = service.generate(withoutProfile, generatedAt);

    expect(plan.nutrition).toBeNull();
  });

  it("does not produce nutrition targets without the age", () => {
    const { age: _ignored, ...withoutAge } = completeProfile;

    const plan = service.generate(withoutAge, generatedAt);

    expect(plan.nutrition).toBeNull();
  });

  it("reduces the calories for the fat loss goal", () => {
    const maintain = service.generate(completeProfile, generatedAt);
    const loseFat = service.generate(
      { ...completeProfile, primaryGoal: "LOSE_FAT" },
      generatedAt,
    );

    expect(loseFat.nutrition!.dailyCalories).toBeLessThan(
      maintain.nutrition!.dailyCalories,
    );
  });

  it("raises the calories for the muscle building goal", () => {
    const maintain = service.generate(completeProfile, generatedAt);
    const buildMuscle = service.generate(
      { ...completeProfile, primaryGoal: "BUILD_MUSCLE" },
      generatedAt,
    );

    expect(buildMuscle.nutrition!.dailyCalories).toBeGreaterThan(
      maintain.nutrition!.dailyCalories,
    );
  });

  it("raises the protein target for the muscle building goal", () => {
    const maintain = service.generate(completeProfile, generatedAt);
    const buildMuscle = service.generate(
      { ...completeProfile, primaryGoal: "BUILD_MUSCLE" },
      generatedAt,
    );

    expect(buildMuscle.nutrition!.proteinGrams).toBeGreaterThan(
      maintain.nutrition!.proteinGrams,
    );
  });

  it("raises the daily step goal with the activity level", () => {
    const sedentary = service.generate(
      { ...completeProfile, activityLevel: "SEDENTARY" },
      generatedAt,
    );
    const veryActive = service.generate(
      { ...completeProfile, activityLevel: "VERY_ACTIVE" },
      generatedAt,
    );

    expect(veryActive.movement.dailySteps).toBeGreaterThan(
      sedentary.movement.dailySteps,
    );
  });

  it("uses the training days and duration of the profile", () => {
    const plan = service.generate(
      { ...completeProfile, workoutDaysPerWeek: 4 },
      generatedAt,
    );

    expect(plan.training.daysPerWeek).toBe(4);
    expect(plan.training.sessionMinutes).toBe(45);
    expect(plan.training.weeklySplit).toHaveLength(4);
  });

  it("keeps the preferences of the user when they are given", () => {
    const plan = service.generate(
      { ...completeProfile, workoutPreferences: ["MOBILITY", "WALKING"] },
      generatedAt,
    );

    expect(plan.training.focus).toEqual(["MOBILITY", "WALKING"]);
  });

  it("is deterministic", () => {
    const first = service.generate(completeProfile, generatedAt);
    const second = service.generate(completeProfile, generatedAt);

    expect(first).toEqual(second);
  });

  it("summarizes the plan for the clients", () => {
    const plan = service.generate(completeProfile, generatedAt);
    const summary = service.summarize(plan);

    expect(summary.workoutsPerWeek).toBe(3);
    expect(summary.averageSessionMinutes).toBe(45);
    expect(summary.nutrition).toEqual(plan.nutrition);
  });
});
