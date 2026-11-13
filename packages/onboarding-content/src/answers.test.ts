import { describe, expect, it } from "vitest";

import { reviewRows, toggleValue } from "./answers";

describe("toggleValue", () => {
  it("adds a value that is not selected", () => {
    expect(toggleValue(["GYM"], "HOME")).toEqual(["GYM", "HOME"]);
  });

  it("removes a value that is already selected", () => {
    expect(toggleValue(["GYM", "HOME"], "HOME")).toEqual(["GYM"]);
  });

  it("keeps the list untouched when the value is unknown", () => {
    expect(toggleValue([], "GYM")).toEqual(["GYM"]);
  });
});

describe("reviewRows", () => {
  it("shows a dash for an answer that is still missing", () => {
    const rows = reviewRows({}, "en");

    expect(
      rows.find((row) => row.label === "Your goal")?.value,
    ).toBeUndefined();
    expect(
      rows.find((row) => row.label === "Your start")?.value,
    ).toBeUndefined();
  });

  it("describes the goal in the user's words", () => {
    const rows = reviewRows({ primaryGoal: "LOSE_FAT" }, "en");

    expect(rows.find((row) => row.label === "Your goal")?.value).toBe(
      "Lose fat",
    );
  });

  it("formats the body measurements in the unit system of the user", () => {
    const rows = reviewRows(
      {
        units: "METRIC",
        heightCm: 170,
        weightKg: 65,
      },
      "en",
    );

    expect(rows.find((row) => row.label === "Your start")?.value).toContain(
      "170",
    );
    expect(rows.find((row) => row.label === "Your start")?.value).toContain(
      "65",
    );
  });

  it("describes the training schedule", () => {
    const rows = reviewRows(
      {
        workoutDaysPerWeek: 3,
        workoutDurationMinutes: 45,
      },
      "en",
    );

    expect(rows.find((row) => row.label === "Training")?.value).toBe(
      "3 days · 45 min",
    );
  });
});
