import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryOnboardingRepository,
} from "../../../test/fakes/memory";
import { OnboardingService } from "./onboarding.service";
import { OnboardingError } from "./onboarding.errors";
import { PlanService } from "./plan.service";

function createService() {
  const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
  const repository = createMemoryOnboardingRepository();
  const triggers: { userId: string; trigger: string }[] = [];
  const service = new OnboardingService({
    repository,
    planService: new PlanService(),
    now: clock.now,
    healthSnapshot: {
      recomputeQuietly: async (userId, trigger) => {
        triggers.push({ userId, trigger });
      },
    },
  });
  return { service, repository, clock, triggers };
}

const answers = {
  primaryGoal: "LOSE_FAT" as const,
  units: "METRIC" as const,
  age: 28,
  physiologicalProfile: "FEMALE" as const,
  heightCm: 172,
  weightKg: 78,
  activityLevel: "LIGHTLY_ACTIVE" as const,
  trainingExperience: "REGULAR" as const,
  workoutDaysPerWeek: 4,
  workoutDurationMinutes: 45,
};

describe("OnboardingService.getState", () => {
  it("reports a not started onboarding for an unknown user", async () => {
    const { service } = createService();

    const state = await service.getState("user-1");

    expect(state.status).toBe("NOT_STARTED");
    expect(state.currentStep).toBe("WELCOME");
    expect(state.profile).toEqual({});
  });

  it("returns the stored draft", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", {
      currentStep: "BODY_PROFILE",
      profile: { heightCm: 172 },
    });
    const state = await service.getState("user-1");

    expect(state.status).toBe("IN_PROGRESS");
    expect(state.profile.heightCm).toBe(172);
  });

  it("resumes from the first step with a missing required answer", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", {
      currentStep: "ACTIVITY_LEVEL",
      profile: { primaryGoal: "LOSE_FAT", units: "METRIC" },
    });

    const state = await service.getState("user-1");

    expect(state.currentStep).toBe("BASIC_PROFILE");
  });

  it("keeps the stored step when every earlier answer is present", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", {
      currentStep: "ACTIVITY_LEVEL",
      profile: answers,
    });

    const state = await service.getState("user-1");

    expect(state.currentStep).toBe("ACTIVITY_LEVEL");
  });
});

describe("OnboardingService.saveDraft", () => {
  it("merges the answers of a step into the stored profile", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", { profile: { primaryGoal: "LOSE_FAT" } });
    const state = await service.saveDraft("user-1", {
      profile: { heightCm: 172 },
    });

    expect(state.profile.primaryGoal).toBe("LOSE_FAT");
    expect(state.profile.heightCm).toBe(172);
  });

  it("does not erase an answer that the client did not send", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", { profile: { primaryGoal: "LOSE_FAT" } });
    const state = await service.saveDraft("user-1", {
      profile: { heightCm: 172 },
    });

    expect(state.profile.primaryGoal).toBe("LOSE_FAT");
  });

  it("rejects a save on a completed onboarding", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", { profile: answers });
    await service.complete("user-1");

    await expect(
      service.saveDraft("user-1", { profile: { heightCm: 170 } }),
    ).rejects.toThrow(OnboardingError);
  });
});

describe("OnboardingService.dismiss", () => {
  it("keeps the answers when the user continues later", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", { profile: { primaryGoal: "LOSE_FAT" } });
    const state = await service.dismiss("user-1");

    expect(state.dismissed).toBe(true);
    expect(state.profile.primaryGoal).toBe("LOSE_FAT");
  });

  it("resumes from the stored step", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", {
      currentStep: "ACTIVITY_LEVEL",
      profile: answers,
    });
    const state = await service.dismiss("user-1");

    expect(state.currentStep).toBe("ACTIVITY_LEVEL");
  });

  it("does nothing when the onboarding was never started", async () => {
    const { service } = createService();

    const state = await service.dismiss("user-1");

    expect(state.status).toBe("NOT_STARTED");
    expect(state.dismissed).toBe(false);
  });
});

describe("OnboardingService.complete", () => {
  it("rejects a completion when required answers are missing", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", { profile: { primaryGoal: "LOSE_FAT" } });

    await expect(service.complete("user-1")).rejects.toThrow(OnboardingError);
  });

  it("does not complete the onboarding when a required answer is missing", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", {
      profile: { ...answers, heightCm: undefined },
    });

    await expect(service.complete("user-1")).rejects.toThrow(OnboardingError);
    const state = await service.getState("user-1");
    expect(state.status).toBe("IN_PROGRESS");
  });

  it.each(["age", "physiologicalProfile"] as const)(
    "refuses to complete without the %s of the nutrition model",
    async (field) => {
      const { service } = createService();

      await service.saveDraft("user-1", {
        profile: { ...answers, [field]: undefined },
      });

      await expect(service.complete("user-1")).rejects.toMatchObject({
        code: "ONBOARDING_INCOMPLETE",
      });
    },
  );

  it("completes the onboarding with nutrition targets", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", { profile: answers });
    const result = await service.complete("user-1");

    expect(result.plan.nutrition).not.toBeNull();
  });

  it("completes the onboarding and returns the plan summary", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", { profile: answers });
    const result = await service.complete("user-1");

    expect(result.status).toBe("COMPLETED");
    expect(result.plan.workoutsPerWeek).toBe(4);
    expect(result.plan.averageSessionMinutes).toBe(45);
  });

  it("marks the onboarding as completed", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", { profile: answers });
    await service.complete("user-1");

    const state = await service.getState("user-1");
    expect(state.status).toBe("COMPLETED");
    expect(state.completedAt).not.toBeNull();
  });

  it("does not create a second plan when the completion is retried", async () => {
    const { service, repository } = createService();

    await service.saveDraft("user-1", { profile: answers });
    const first = await service.complete("user-1");
    const second = await service.complete("user-1");

    expect(repository.planCreations).toBe(1);
    expect(second.plan).toEqual(first.plan);
  });

  it("keeps the answers when the plan generation is retried", async () => {
    const { service } = createService();

    await service.saveDraft("user-1", { profile: answers });
    await service.complete("user-1");
    await service.complete("user-1");

    const state = await service.getState("user-1");
    expect(state.profile.primaryGoal).toBe("LOSE_FAT");
    expect(state.profile.workoutDaysPerWeek).toBe(4);
  });

  it("materializes the state of the user when the onboarding completes", async () => {
    const { service, triggers } = createService();

    await service.saveDraft("user-1", { profile: answers });
    await service.complete("user-1");

    // The onboarding writes the plan, so the state of the user is
    // materialized at that moment.
    expect(triggers).toEqual([
      { userId: "user-1", trigger: "ONBOARDING_COMPLETED" },
    ]);
  });

  it("never fails the onboarding when the state cannot be computed", async () => {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const repository = createMemoryOnboardingRepository();
    const service = new OnboardingService({
      repository,
      planService: new PlanService(),
      now: clock.now,
      healthSnapshot: {
        recomputeQuietly: async () => {
          throw new Error("The database is not available.");
        },
      },
    });

    await service.saveDraft("user-1", { profile: answers });

    // The user has a plan even when the state could not be computed.
    await expect(service.complete("user-1")).resolves.toMatchObject({
      status: "COMPLETED",
    });
  });
});
