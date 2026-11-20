import { describe, expect, it } from "vitest";

import {
  createMemoryBodyRepository,
  createMemoryCoachRepository,
  createMemoryHealthRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
} from "../../../test/fakes/memory";

import { HealthSnapshotService } from "./health-snapshot.service";

/**
 * The moment the tests consider to be now.
 *
 * The moment is in the afternoon of Ho Chi Minh, so the local day of the
 * snapshot is the day of the tests.
 */
const NOW = new Date("2026-11-20T09:00:00.000Z");

const TIME_ZONE = "Asia/Ho_Chi_Minh";

/**
 * The services of the tests, wired to in-memory repositories.
 */
function createServices() {
  const repository = createMemoryHealthRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const nutritionRepository = createMemoryNutritionRepository();
  const coachRepository = createMemoryCoachRepository();
  const bodyRepository = createMemoryBodyRepository();

  const service = new HealthSnapshotService({
    repository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    bodyRepository,
    now: () => NOW,
    timeZone: () => TIME_ZONE,
  });

  return {
    repository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    bodyRepository,
    service,
  };
}

/**
 * Give a user a plan with a nutrition target.
 */
async function withPlan(
  services: ReturnType<typeof createServices>,
  userId = "user-1",
) {
  await services.onboardingRepository.createInitialPlan({
    id: `plan-${userId}`,
    userId,
    data: {
      goal: "LOSE_FAT",
      nutrition: {
        dailyCalories: 1800,
        proteinGrams: 130,
        fatGrams: 55,
        carbohydrateGrams: 185,
      },
      training: {
        daysPerWeek: 3,
        sessionMinutes: 45,
        focus: [],
        weeklySplit: [],
      },
      movement: { dailySteps: 8000 },
      generatedAt: NOW.toISOString(),
    },
    now: NOW.toISOString(),
  });
}

describe("the materialized health state", () => {
  it("writes a snapshot of a user who has a plan", async () => {
    const services = createServices();
    await withPlan(services);

    const snapshot = await services.service.recompute("user-1", "MEAL_LOGGED");

    expect(snapshot).not.toBeNull();
    expect(snapshot!.nutritionTarget).toEqual({
      calories: 1800,
      proteinGrams: 130,
      fatGrams: 55,
      carbohydrateGrams: 185,
    });
    expect(snapshot!.dailySteps).toBe(8000);
    expect(snapshot!.missingInputs).toContain("weight");
  });

  it("writes the snapshot into the repository", async () => {
    const services = createServices();
    await withPlan(services);

    await services.service.recompute("user-1", "MEAL_LOGGED");

    const stored = await services.repository.findLatestSnapshot("user-1");

    expect(stored).not.toBeNull();
    expect(stored!.nutritionTarget?.calories).toBe(1800);
    expect(stored!.date).toBe("2026-11-20");
    expect(stored!.timezone).toBe(TIME_ZONE);
  });

  it("marks the missing inputs of a user who has no plan", async () => {
    const services = createServices();

    const snapshot = await services.service.recompute("user-1", "MEAL_LOGGED");

    expect(snapshot!.nutritionTarget).toBeNull();
    expect(snapshot!.missingInputs).toContain("nutrition_target");
    expect(snapshot!.missingInputs).toContain("body_state");
  });

  it("keeps the state of a user with no session empty", async () => {
    const services = createServices();
    await withPlan(services);

    const snapshot = await services.service.recompute("user-1", "MEAL_LOGGED");

    expect(snapshot!.bodyState).toBeNull();
    expect(snapshot!.recovery).toBeNull();
  });

  it("never fails the event when the snapshot cannot be written", async () => {
    const services = createServices();
    await withPlan(services);

    // The repository is broken on purpose: the event must still succeed.
    services.repository.saveSnapshot = async () => {
      throw new Error("The database is not available.");
    };

    await expect(
      services.service.recomputeQuietly("user-1", "MEAL_LOGGED"),
    ).resolves.toBeUndefined();
  });

  it("reads the latest snapshot of a user", async () => {
    const services = createServices();
    await withPlan(services);

    await services.service.recompute("user-1", "MEAL_LOGGED");

    const snapshot = await services.service.getLatest("user-1");

    expect(snapshot).not.toBeNull();
    expect(snapshot!.nutritionTarget?.calories).toBe(1800);
  });

  it("has no snapshot for a user who never had an event", async () => {
    const services = createServices();

    expect(await services.service.getLatest("user-1")).toBeNull();
  });
});
