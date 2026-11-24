import { describe, expect, it } from "vitest";

import {
  currentMealSlot,
  DAY_MEAL_SLOTS,
  hourInTimeZone,
  remainingMealSlots,
} from "./meal-slot";

describe("the meal slot of the day", () => {
  it("names the slot of the hour of the day", () => {
    expect(currentMealSlot({ hour: 7 })).toBe("BREAKFAST");
    expect(currentMealSlot({ hour: 12 })).toBe("LUNCH");
    expect(currentMealSlot({ hour: 19 })).toBe("DINNER");
  });

  it("names the snack of the evening", () => {
    // The snack is an addition: it never replaces a main meal.
    expect(currentMealSlot({ hour: 22 })).toBe("DINNER");
  });

  it("names no slot in the middle of the night", () => {
    expect(currentMealSlot({ hour: 3 })).toBeNull();
    expect(currentMealSlot({ hour: 4 })).toBeNull();
  });

  it("proposes the next slot when the user already logged the meal of the hour", () => {
    expect(
      currentMealSlot({ hour: 11, loggedSlots: ["BREAKFAST"] }),
    ).toBe("LUNCH");
    expect(
      currentMealSlot({ hour: 12, loggedSlots: ["BREAKFAST", "LUNCH"] }),
    ).toBe("DINNER");
  });

  it("keeps the slot of the hour when every slot is logged", () => {
    expect(
      currentMealSlot({
        hour: 12,
        loggedSlots: ["BREAKFAST", "LUNCH", "DINNER"],
      }),
    ).toBe("LUNCH");
  });

  it("ignores a slot that was logged at another time", () => {
    // A snack never fills the breakfast.
    expect(
      currentMealSlot({ hour: 7, loggedSlots: ["SNACK"] }),
    ).toBe("BREAKFAST");
  });

  it("clamps an hour outside the day", () => {
    // The day is over at 23:00: no meal is expected any more.
    expect(currentMealSlot({ hour: 99 })).toBeNull();
    expect(currentMealSlot({ hour: -5 })).toBeNull();
    expect(currentMealSlot({ hour: Number.NaN })).toBeNull();
  });
});

describe("the slots that are still to come", () => {
  it("lists the slots the day still asks for", () => {
    expect(remainingMealSlots({ hour: 7 })).toEqual([
      "BREAKFAST",
      "LUNCH",
      "DINNER",
    ]);
  });

  it("drops the slots the user already logged", () => {
    expect(remainingMealSlots({ hour: 12, loggedSlots: ["BREAKFAST"] })).toEqual([
      "LUNCH",
      "DINNER",
    ]);
  });

  it("drops the slots that closed", () => {
    expect(remainingMealSlots({ hour: 17 })).toEqual(["DINNER"]);
    expect(remainingMealSlots({ hour: 23 })).toEqual([]);
  });

  it("never lists the snack", () => {
    expect(remainingMealSlots({ hour: 12 })).not.toContain("SNACK");
    expect(DAY_MEAL_SLOTS).not.toContain("SNACK");
  });
});

describe("the hour of a moment in a time zone", () => {
  it("reads the hour of the morning in Vietnam", () => {
    const moment = new Date("2026-11-24T04:30:00.000Z");

    expect(hourInTimeZone(moment, "Asia/Ho_Chi_Minh")).toBe(11);
  });

  it("reads the hour of the evening in Vietnam", () => {
    const moment = new Date("2026-11-24T14:00:00.000Z");

    expect(hourInTimeZone(moment, "Asia/Ho_Chi_Minh")).toBe(21);
  });

  it("falls back to the hour of the device on an unknown time zone", () => {
    const moment = new Date("2026-11-24T04:30:00.000Z");

    expect(hourInTimeZone(moment, "Not/AZone")).toBe(
      moment.getHours(),
    );
  });
});
