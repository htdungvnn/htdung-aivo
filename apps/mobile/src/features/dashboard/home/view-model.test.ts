import { describe, expect, it } from "vitest";

import {
  latestMeal,
  mealName,
  mealSourceKey,
  mealTypeKey,
  ringStatus,
  ringStatusKey,
  weekDays,
  weekProgress,
  weightChange,
  weekdayLabel,
} from "./view-model";

/**
 * The view model of the Home dashboard.
 *
 * The view model never calculates a metric: it reads the numbers the server
 * sent and names them. The tests here keep the naming honest, because a wrong
 * key shows the wrong sentence to a user who is trying to understand their
 * own day.
 */
describe("the view model of the Home", () => {
  it("names the state of a ring", () => {
    expect(ringStatus(1)).toBe("good");
    expect(ringStatus(0.7)).toBe("close");
    expect(ringStatus(0.2)).toBe("behind");
    expect(ringStatus(null)).toBe("behind");
  });

  it("maps the state of a ring onto a key", () => {
    expect(ringStatusKey("good")).toBe("dashboard.home.status.good");
    expect(ringStatusKey("close")).toBe("dashboard.home.status.close");
    expect(ringStatusKey("behind")).toBe("dashboard.home.status.behind");
  });

  it("names the slot of a meal", () => {
    expect(mealTypeKey("BREAKFAST")).toBe("dashboard.home.meal.type.breakfast");
    expect(mealTypeKey("LUNCH")).toBe("dashboard.home.meal.type.lunch");
    expect(mealTypeKey("DINNER")).toBe("dashboard.home.meal.type.dinner");
    expect(mealTypeKey("SNACK")).toBe("dashboard.home.meal.type.snack");
  });

  it("names the source of a meal, and leaves out the source it has no name for", () => {
    expect(mealSourceKey("SCAN")).toBe("dashboard.home.meal.source.scan");
    expect(mealSourceKey("MEAL_PLAN")).toBe("dashboard.home.meal.source.plan");
    expect(mealSourceKey("MANUAL")).toBeNull();
  });

  it("shows the meal that was logged last", () => {
    const meals = [
      { id: "a", consumedAt: "2026-11-23T08:00:00.000Z", foods: [{ name: "Cháo" }] },
      { id: "b", consumedAt: "2026-11-23T12:00:00.000Z", foods: [{ name: "Cơm" }] },
    ] as never;

    expect(mealName(latestMeal(meals)!)).toBe("Cơm");
  });

  it("has no meal when the day carries none", () => {
    expect(latestMeal([])).toBeNull();
  });

  it("names a day of the week the way a Vietnamese calendar writes it", () => {
    // 2026-11-23 is a Monday, the second day of the week.
    expect(weekdayLabel("2026-11-23")).toBe("T2");
    expect(weekdayLabel("2026-11-22")).toBe("CN");
  });

  it("has no name for a day that does not exist", () => {
    expect(weekdayLabel("not-a-day")).toBe("");
  });

  it("marks the day the user is on", () => {
    const days = [
      { date: "2026-11-22", state: "DONE", goalCompleted: true },
      { date: "2026-11-23", state: "ACTIVE", goalCompleted: false },
    ] as never;

    const week = weekDays(days, "2026-11-23");

    expect(week[0]?.isToday).toBe(false);
    expect(week[1]?.isToday).toBe(true);
  });

  it("counts only the days that reached the goal", () => {
    const days = [
      { date: "2026-11-21", state: "DONE", goalCompleted: true },
      { date: "2026-11-22", state: "MISSED", goalCompleted: false },
      { date: "2026-11-23", state: "ACTIVE", goalCompleted: true },
    ] as never;

    expect(weekProgress(days)).toEqual({ reached: 2, total: 3, label: "2/3" });
  });

  it("writes the change of the weight with its sign", () => {
    const dashboard = { body: { change: 0.4 } } as never;

    expect(weightChange(dashboard)).toEqual({ value: "+0.4 kg", direction: "up" });
  });

  it("has no change of the weight when the server sends none", () => {
    const dashboard = { body: { change: null } } as never;

    expect(weightChange(dashboard)).toBeNull();
  });
});
