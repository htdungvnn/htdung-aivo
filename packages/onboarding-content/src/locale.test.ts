import { describe, expect, it } from "vitest";

import {
  activityOptions,
  equipmentOptions,
  experienceOptions,
  fieldsetLabels,
  foodContextOptions,
  goalOptions,
  locationOptions,
  nutritionOptions,
  preferenceOptions,
  reviewRows,
  sleepOptions,
  stepContext,
  stepLeads,
  stepTitles,
  trainingTimeOptions,
  unitOptions,
} from "./index";

describe("the onboarding options", () => {
  it("describes the goals in the language of the locale", () => {
    expect(goalOptions("vi")[0]?.label).toBe("Giảm mỡ");
    expect(goalOptions("en")[0]?.label).toBe("Lose fat");
  });

  it("keeps the same values in both languages", () => {
    expect(goalOptions("vi").map((o) => o.value)).toEqual(
      goalOptions("en").map((o) => o.value),
    );
    expect(activityOptions("vi").map((o) => o.value)).toEqual(
      activityOptions("en").map((o) => o.value),
    );
  });

  it("translates the description of an option too", () => {
    const vi = activityOptions("vi")[0];
    const en = activityOptions("en")[0];

    expect(vi?.description).toBeTruthy();
    expect(en?.description).toBeTruthy();
    expect(vi?.description).not.toBe(en?.description);
  });

  it("translates every option group", () => {
    const groups = [
      goalOptions,
      unitOptions,
      activityOptions,
      experienceOptions,
      locationOptions,
      equipmentOptions,
      preferenceOptions,
      nutritionOptions,
      foodContextOptions,
      sleepOptions,
      trainingTimeOptions,
    ] as const;

    for (const group of groups) {
      expect(group("vi")[0]?.label, group.name).not.toBe(
        group("en")[0]?.label,
      );
    }
  });
});

describe("the onboarding copy", () => {
  it("translates the title of every step", () => {
    expect(stepTitles("vi").WELCOME).toContain("kế hoạch");
    expect(stepTitles("en").WELCOME).toContain("plan");
    expect(stepTitles("vi").WELCOME).not.toBe(stepTitles("en").WELCOME);
  });

  it("translates the supporting text of a step", () => {
    expect(stepLeads("vi").PRIMARY_GOAL).toBeTruthy();
    expect(stepLeads("en").PRIMARY_GOAL).toBeTruthy();
    expect(stepLeads("vi").PRIMARY_GOAL).not.toBe(
      stepLeads("en").PRIMARY_GOAL,
    );
  });

  it("translates the explanation of why AIVO asks", () => {
    expect(stepContext("vi").PRIMARY_GOAL).toBeTruthy();
    expect(stepContext("en").PRIMARY_GOAL).toBeTruthy();
    expect(stepContext("vi").PRIMARY_GOAL).not.toBe(
      stepContext("en").PRIMARY_GOAL,
    );
  });

  it("translates the labels of the multi choice groups", () => {
    expect(fieldsetLabels("vi").workoutLocations).not.toBe(
      fieldsetLabels("en").workoutLocations,
    );
  });
});

describe("reviewRows", () => {
  it("describes the goal in the language of the locale", () => {
    const vi = reviewRows({ primaryGoal: "LOSE_FAT" }, "vi");
    const en = reviewRows({ primaryGoal: "LOSE_FAT" }, "en");

    expect(vi[0]?.value).toBe("Giảm mỡ");
    expect(en[0]?.value).toBe("Lose fat");
  });

  it("labels the rows in the language of the locale", () => {
    const vi = reviewRows({}, "vi");
    const en = reviewRows({}, "en");

    expect(vi[0]?.label).toBe("Mục tiêu của bạn");
    expect(en[0]?.label).toBe("Your goal");
  });

  it("falls back to the default locale", () => {
    expect(reviewRows({ primaryGoal: "LOSE_FAT" })[0]?.value).toBe(
      "Giảm mỡ",
    );
  });
});
