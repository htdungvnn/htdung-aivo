import type { InitialPlan } from "@aivo/types";
import { describe, expect, it } from "vitest";

import { createSqliteD1, insertUser } from "../../../test/fakes/sqlite-d1";

import { createD1OnboardingRepository } from "./onboarding.repository";

const PLAN: InitialPlan = {
  goal: "LOSE_FAT",
  nutrition: null,
  training: {
    daysPerWeek: 3,
    sessionMinutes: 45,
    focus: ["STRENGTH"],
    weeklySplit: ["FULL_BODY", "REST", "FULL_BODY", "REST", "FULL_BODY", "REST", "REST"],
  },
  movement: { dailySteps: 6000 },
  generatedAt: "2026-11-19T00:00:00.000Z",
} as unknown as InitialPlan;

describe("the D1 onboarding repository", () => {
  it("replaces the content of a plan and keeps its identity", async () => {
    const { db, sqlite } = createSqliteD1();
    insertUser(sqlite, "user-1");
    insertUser(sqlite, "user-2");
    const repository = createD1OnboardingRepository(db);

    await repository.createInitialPlan({
      id: "plan-1",
      userId: "user-1",
      data: PLAN,
      now: "2026-11-19T00:00:00.000Z",
    });
    await repository.createInitialPlan({
      id: "plan-2",
      userId: "user-2",
      data: PLAN,
      now: "2026-11-19T00:00:00.000Z",
    });

    const nutrition = {
      dailyCalories: 1377,
      proteinGrams: 97,
      fatGrams: 38,
      carbohydrateGrams: 159,
    };

    const stored = await repository.updateInitialPlan({
      userId: "user-1",
      data: { ...PLAN, nutrition },
    });

    expect(stored?.id).toBe("plan-1");
    expect(stored?.createdAt).toBe("2026-11-19T00:00:00.000Z");
    expect(stored?.data.nutrition).toEqual(nutrition);
    // The plan of another user is untouched.
    expect((await repository.findInitialPlan("user-2"))?.data.nutrition).toBeNull();
  });

  it("never creates a plan", async () => {
    const { db, sqlite } = createSqliteD1();
    insertUser(sqlite, "user-1");
    const repository = createD1OnboardingRepository(db);

    expect(
      await repository.updateInitialPlan({ userId: "user-1", data: PLAN }),
    ).toBeNull();
    expect(await repository.findInitialPlan("user-1")).toBeNull();
  });
});
