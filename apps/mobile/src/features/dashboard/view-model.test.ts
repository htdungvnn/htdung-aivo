import { describe, expect, it } from "vitest";

import { briefKey, briefValues, periodKey } from "./view-model";

/**
 * The dashboard view model.
 *
 * The keys of the recommended actions left with the section of the next
 * actions, which was removed from the Mobile dashboard.
 */
describe("the dashboard view model", () => {
  it("maps every kind of a brief statement onto a key", () => {
    expect(briefKey("workout_consistency_up")).toBe(
      "dashboard.brief.workout_consistency_up",
    );
    expect(briefKey("nothing_logged")).toBe("dashboard.brief.nothing_logged");
  });

  it("maps a period onto a key", () => {
    expect(periodKey("30d")).toBe("dashboard.period.30d");
  });

  it("keeps the values the statement carries", () => {
    const values = briefValues({ current: 3, previous: 2, unit: "sessions" });

    expect(values).toEqual({ current: 3, previous: 2 });
  });

  it("leaves out a value the statement does not carry", () => {
    const values = briefValues({ current: 3, previous: null });

    expect(values).toEqual({ current: 3 });
    expect("previous" in values).toBe(false);
  });

  it("never interpolates an empty value", () => {
    expect(briefValues({})).toEqual({});
  });
});
