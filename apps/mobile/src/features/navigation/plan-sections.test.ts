import { describe, expect, it } from "vitest";

import { PLAN_SECTIONS } from "@/features/navigation/plan-sections";

/**
 * The Plan destination.
 *
 * The destination answers the question "what should I do?", but it used to
 * render a title and a sentence while the six sections of the plan were
 * implemented and reachable only through a deep link.
 *
 * The nutrition is not one of the sections any more: the meal plan is the
 * sixth tab of the app, so it has a destination of its own.
 */
describe("the Plan destination", () => {
  it("lists the sections of the plan", () => {
    expect(PLAN_SECTIONS.map((section) => section.id)).toEqual([
      "today",
      "week",
      "workout",
      "missions",
    ]);
  });

  it("opens the plan of the day first", () => {
    expect(PLAN_SECTIONS[0]?.href).toBe("/plan/today");
  });

  it("reaches every section that the route tree declares", () => {
    const hrefs = PLAN_SECTIONS.map((section) => section.href);

    expect(hrefs).toContain("/plan/today");
    expect(hrefs).toContain("/plan/week");
    expect(hrefs).toContain("/plan/workout");
    expect(hrefs).toContain("/plan/missions");
  });

  it("opens the workout home, not the exercise picker", () => {
    // The workout home carries the readiness, the start of a session and
    // the history. The row used to open the picker, one level deeper, so
    // the readiness and the history were not reachable from the Plan.
    const workout = PLAN_SECTIONS.find((section) => section.id === "workout");

    expect(workout?.href).toBe("/plan/workout");
  });

  it("does not carry the nutrition, which has a tab of its own", () => {
    const hrefs = PLAN_SECTIONS.map((section) => section.href);

    expect(hrefs).not.toContain("/plan/nutrition");
    expect(hrefs).not.toContain("/plan/nutrition/meal-plan");
  });

  it("gives every section an icon", () => {
    for (const section of PLAN_SECTIONS) {
      expect(section.icon, section.id).toBeTruthy();
    }
  });
});
