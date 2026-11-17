import { describe, expect, it } from "vitest";

import {
  actionKey,
  actionReasonKey,
  actionRoute,
  actionValues,
  briefKey,
  briefValues,
  periodKey,
} from "./view-model";

describe("the dashboard view model", () => {
  it("maps every kind of a brief statement onto a key", () => {
    expect(briefKey("workout_consistency_up")).toBe(
      "dashboard.brief.workout_consistency_up",
    );
    expect(briefKey("nothing_logged")).toBe("dashboard.brief.nothing_logged");
  });

  it("maps every kind of an action onto a key", () => {
    expect(actionKey("add_protein")).toBe("dashboard.action.add_protein");
    expect(actionReasonKey("add_protein")).toBe(
      "dashboard.action.reason.add_protein",
    );
  });

  it("writes the reason without a number when the number is missing", () => {
    // A user without a plan has no number of sessions left. The sentence
    // with the number used to print "Bạn còn {current} buổi".
    expect(actionReasonKey("start_workout", { current: null })).toBe(
      "dashboard.action.reason.start_workout_unplanned",
    );
    expect(actionReasonKey("start_workout", { current: 2 })).toBe(
      "dashboard.action.reason.start_workout",
    );
  });

  it("opens the feature an action is about", () => {
    // A workout of the day lives in the Plan; only the question to the coach
    // opens the chat of the Coach.
    expect(actionRoute("start_workout")).toBe("/plan/workout");
    expect(actionRoute("ask_coach")).toBe("/coach");
    expect(actionRoute("log_meal")).toBe("/plan/nutrition");
    expect(actionRoute("add_protein")).toBe("/plan/nutrition");
    expect(actionRoute("review_analysis")).toBe("/progress");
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
    const values = actionValues({});

    expect(values).toEqual({});
  });
});
